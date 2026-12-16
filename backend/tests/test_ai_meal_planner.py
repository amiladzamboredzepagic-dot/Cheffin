import json
import unittest
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, patch

from bson import ObjectId
from graphql import GraphQLError

from app.meal_planner.ai_service import (
    MealPlanAssignment,
    MealPlanGenerationError,
    recommend_meal_plan,
)
from app.core.config import settings
from app.graphql.schema import schema
from app.meal_planner.service import apply_meal_plan, preview_meal_plan


class FakeCursor:
    def __init__(self, documents: list[dict]) -> None:
        self.documents = documents

    def __aiter__(self):
        return self._iterate()

    async def _iterate(self):
        for document in self.documents:
            yield document


class FakeCollection:
    def __init__(self, documents: list[dict] | None = None) -> None:
        self.documents = documents or []

    def find(self, query: dict, projection: dict | None = None) -> FakeCursor:
        matches = []
        for document in self.documents:
            if any(
                document.get(key) != value
                for key, value in query.items()
                if key != "date" and not isinstance(value, dict)
            ):
                continue
            date_filter = query.get("date")
            if date_filter and not (
                date_filter["$gte"] <= document.get("date", "") <= date_filter["$lte"]
            ):
                continue
            if projection:
                document = {
                    key: value
                    for key, value in document.items()
                    if key == "_id" or projection.get(key)
                }
            matches.append(document)
        return FakeCursor(matches)

    async def find_one(self, query: dict) -> dict | None:
        return next(
            (
                document
                for document in self.documents
                if all(document.get(key) == value for key, value in query.items())
            ),
            None,
        )

    async def update_one(
        self,
        query: dict,
        update: dict,
        upsert: bool = False,
    ) -> SimpleNamespace:
        existing = await self.find_one(query)
        if existing is not None or not upsert:
            return SimpleNamespace(upserted_id=None)
        document = {"_id": ObjectId(), **update.get("$setOnInsert", {})}
        self.documents.append(document)
        return SimpleNamespace(upserted_id=document["_id"])


class FakeDatabase:
    def __init__(
        self,
        recipes: list[dict],
        saved_recipes: list[dict],
        meal_plan_entries: list[dict],
    ) -> None:
        self.collections = {
            "recipes": FakeCollection(recipes),
            "saved_recipes": FakeCollection(saved_recipes),
            "meal_plan_entries": FakeCollection(meal_plan_entries),
        }

    def __getitem__(self, collection_name: str) -> FakeCollection:
        return self.collections[collection_name]


class AiMealPlannerTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.owner_id = "user-1"
        self.own_recipe_id = ObjectId()
        self.saved_recipe_id = ObjectId()
        self.unavailable_recipe_id = ObjectId()
        self.existing_recipe_id = ObjectId()
        self.own_recipe = {
            "_id": self.own_recipe_id,
            "owner_id": self.owner_id,
            "title": "Family pasta",
            "ingredients": ["chicken breast", "pasta"],
            "meal_type": "dinner",
            "dietary_preferences": [],
            "cuisine": "italian",
            "prep_time_minutes": 25,
            "is_private": True,
        }
        self.saved_recipe = {
            "_id": self.saved_recipe_id,
            "owner_id": "user-2",
            "title": "Tomato soup",
            "ingredients": ["tomatoes", "vegetable stock"],
            "meal_type": "dinner",
            "dietary_preferences": ["vegetarian"],
            "cuisine": None,
            "prep_time_minutes": 20,
            "is_private": False,
        }
        self.unavailable_recipe = {
            **self.saved_recipe,
            "_id": self.unavailable_recipe_id,
            "title": "Unsaved public recipe",
        }
        self.existing_entry = {
            "_id": ObjectId(),
            "owner_id": self.owner_id,
            "date": "2026-12-07",
            "meal": "dinner",
            "recipe_id": self.existing_recipe_id,
        }
        self.database = FakeDatabase(
            [
                self.own_recipe,
                self.saved_recipe,
                self.unavailable_recipe,
            ],
            [{"owner_id": self.owner_id, "recipe_id": self.saved_recipe_id}],
            [self.existing_entry],
        )

    async def test_preference_options_are_provided_by_the_server(self) -> None:
        query = """
            query PreferenceOptions($language: String!) {
              aiMealPlanPreferenceOptions(language: $language) {
                title
                dialogDescription
                breakfastLabel
                breakfastStyles { value label }
                proteinPreferences { value label }
                allergies { value label }
                dietaryPatterns { value label }
              }
            }
            """
        result = await schema.execute(
            query,
            variable_values={"language": "bs"},
        )

        self.assertIsNone(result.errors)
        options = result.data["aiMealPlanPreferenceOptions"]
        self.assertEqual(options["title"], "Preference za obroke (opcionalno)")
        self.assertIn("Odaberite opcionalne preference", options["dialogDescription"])
        self.assertEqual(options["breakfastLabel"], "Vrsta doručka")
        self.assertEqual(
            options["breakfastStyles"],
            [
                {"value": "sweet", "label": "Slatko"},
                {"value": "savory", "label": "Slano"},
            ],
        )
        self.assertEqual(
            [option["value"] for option in options["proteinPreferences"]],
            ["chicken", "beef", "fish", "vegetarian"],
        )
        self.assertEqual(
            [option["value"] for option in options["allergies"]],
            [
                "milk",
                "eggs",
                "fish",
                "shellfish",
                "peanut",
                "tree_nuts",
                "wheat_gluten",
                "soy",
                "sesame",
            ],
        )
        self.assertEqual(
            [option["value"] for option in options["dietaryPatterns"]],
            ["omnivore", "vegetarian", "vegan", "pescatarian"],
        )
        fallback_result = await schema.execute(
            query,
            variable_values={"language": "fr"},
        )
        self.assertIsNone(fallback_result.errors)
        fallback_options = fallback_result.data["aiMealPlanPreferenceOptions"]
        self.assertEqual(fallback_options["title"], "Meal preferences (optional)")
        self.assertIn("Choose optional preferences", fallback_options["dialogDescription"])
        self.assertEqual(fallback_options["breakfastLabel"], "Breakfast style")

    async def test_previews_empty_slots_from_only_owned_and_saved_recipes(self) -> None:
        async def make_assignments(
            slots: list[dict],
            recipes: list[dict],
            preferences: dict[str, Any] | None,
        ):
            recipe_ids = {recipe["id"] for recipe in recipes}
            self.assertEqual(
                recipe_ids,
                {str(self.own_recipe_id), str(self.saved_recipe_id)},
            )
            self.assertEqual(len(slots), 6)
            self.assertEqual(
                preferences,
                {
                    "lunch_preference": "beef",
                    "dinner_preference": "chicken",
                    "allergies": ["peanut"],
                    "dietary_pattern": "omnivore",
                },
            )
            ingredients_by_recipe = {
                recipe["id"]: recipe["ingredients"] for recipe in recipes
            }
            self.assertEqual(
                ingredients_by_recipe[str(self.own_recipe_id)],
                ["chicken breast", "pasta"],
            )
            return [
                MealPlanAssignment(
                    date=slot["date"],
                    meal=slot["meal"],
                    recipe_id=str(
                        self.own_recipe_id
                        if index % 2 == 0
                        else self.saved_recipe_id
                    ),
                )
                for index, slot in enumerate(slots)
            ]

        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new=AsyncMock(side_effect=make_assignments),
        ):
            suggestions = await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                preferences={
                    "lunch_preference": "beef",
                    "dinner_preference": "chicken",
                    "allergies": ["peanut"],
                    "dietary_pattern": "omnivore",
                },
            )

        self.assertEqual(len(suggestions), 6)
        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [self.existing_entry],
        )
        self.assertEqual(
            {suggestion["recipe_id"] for suggestion in suggestions},
            {str(self.own_recipe_id), str(self.saved_recipe_id)},
        )

    async def test_vegan_preference_only_recommends_vegan_tagged_recipes(self) -> None:
        self.saved_recipe["dietary_preferences"] = ["vegan"]

        async def make_assignments(
            slots: list[dict],
            recipes: list[dict],
            preferences: dict[str, Any] | None,
        ):
            self.assertEqual(
                {recipe["id"] for recipe in recipes},
                {str(self.saved_recipe_id)},
            )
            self.assertEqual(preferences, {"dietary_pattern": "vegan"})
            return [
                MealPlanAssignment(
                    date=slot["date"],
                    meal=slot["meal"],
                    recipe_id=str(self.saved_recipe_id),
                )
                for slot in slots
            ]

        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new=AsyncMock(side_effect=make_assignments),
        ):
            suggestions = await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                preferences={"dietary_pattern": "vegan"},
            )

        self.assertTrue(suggestions)
        self.assertEqual(
            {suggestion["recipe_id"] for suggestion in suggestions},
            {str(self.saved_recipe_id)},
        )

    async def test_vegan_preference_returns_no_suggestions_without_vegan_recipes(
        self,
    ) -> None:
        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new_callable=AsyncMock,
        ) as recommend:
            suggestions = await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                preferences={"dietary_pattern": "vegan"},
            )

        self.assertEqual(suggestions, [])
        recommend.assert_not_awaited()

    async def test_rejects_ai_assignments_outside_the_accessible_recipe_set(self) -> None:
        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new=AsyncMock(
                return_value=[
                    MealPlanAssignment(
                        date="2026-12-08",
                        meal="dinner",
                        recipe_id=str(self.unavailable_recipe_id),
                    )
                ]
            ),
        ):
            with self.assertRaises(MealPlanGenerationError):
                await preview_meal_plan(
                    self.database,
                    self.owner_id,
                    "2026-12-07",
                    "2026-12-13",
                )

        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [self.existing_entry],
        )

    async def test_requires_exactly_one_week(self) -> None:
        with self.assertRaises(GraphQLError):
            await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-14",
            )

    async def test_rejects_unsupported_preferences_before_calling_ai(self) -> None:
        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new_callable=AsyncMock,
        ) as recommend:
            with self.assertRaises(GraphQLError):
                await preview_meal_plan(
                    self.database,
                    self.owner_id,
                    "2026-12-07",
                    "2026-12-13",
                    preferences={"allergies": ["unknown"]},
                )

        recommend.assert_not_awaited()

    async def test_replacement_only_suggests_another_recipe_for_the_empty_slot(self) -> None:
        async def make_assignment(
            slots: list[dict],
            recipes: list[dict],
            preferences: dict[str, str | list[str]] | None,
        ):
            self.assertEqual(slots, [{"date": "2026-12-08", "meal": "dinner"}])
            self.assertIsNone(preferences)
            self.assertEqual(
                {recipe["id"] for recipe in recipes}, {str(self.saved_recipe_id)}
            )
            return [
                MealPlanAssignment(
                    date="2026-12-08",
                    meal="dinner",
                    recipe_id=str(self.saved_recipe_id),
                )
            ]

        with (
            patch("app.meal_planner.schema.get_database", return_value=self.database),
            patch(
                "app.meal_planner.service.recommend_meal_plan",
                new=AsyncMock(side_effect=make_assignment),
            ),
        ):
            result = await schema.execute(
                """
                mutation Replace($replacement: AiMealPlanReplacement!) {
                  previewAiMealPlan(
                    startDate: "2026-12-07"
                    endDate: "2026-12-13"
                    replacement: $replacement
                  ) { date meal recipeId }
                }
                """,
                variable_values={
                    "replacement": {
                        "date": "2026-12-08",
                        "meal": "dinner",
                        "recipeId": str(self.own_recipe_id),
                    }
                },
                context_value=SimpleNamespace(user={"sub": self.owner_id}),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(
            result.data["previewAiMealPlan"],
            [
                {
                    "date": "2026-12-08",
                    "meal": "dinner",
                    "recipeId": str(self.saved_recipe_id),
                }
            ],
        )
        self.assertEqual(
            self.database["meal_plan_entries"].documents, [self.existing_entry]
        )

    async def test_can_suggest_a_recipe_for_an_empty_slot_without_replacement(
        self,
    ) -> None:
        async def make_assignment(
            slots: list[dict],
            recipes: list[dict],
            preferences: dict[str, Any] | None,
        ):
            self.assertEqual(slots, [{"date": "2026-12-08", "meal": "dinner"}])
            self.assertIsNone(preferences)
            self.assertEqual(
                {recipe["id"] for recipe in recipes},
                {str(self.own_recipe_id), str(self.saved_recipe_id)},
            )
            return [
                MealPlanAssignment(
                    date="2026-12-08",
                    meal="dinner",
                    recipe_id=str(self.own_recipe_id),
                )
            ]

        with patch(
            "app.meal_planner.service.recommend_meal_plan",
            new=AsyncMock(side_effect=make_assignment),
        ):
            suggestions = await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                replacement={"date": "2026-12-08", "meal": "dinner"},
            )

        self.assertEqual(len(suggestions), 1)
        self.assertEqual(suggestions[0]["recipe_id"], str(self.own_recipe_id))

    async def test_replacement_reports_no_alternative_without_calling_ai(self) -> None:
        self.database["saved_recipes"].documents.clear()
        with patch(
            "app.meal_planner.service.recommend_meal_plan", new_callable=AsyncMock
        ) as recommend:
            result = await preview_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                {
                    "date": "2026-12-08",
                    "meal": "dinner",
                    "recipe_id": str(self.own_recipe_id),
                },
            )
        self.assertEqual(result, [])
        recommend.assert_not_awaited()

    async def test_replacement_rejects_occupied_and_out_of_week_slots(self) -> None:
        for date in ("2026-12-07", "2026-12-14"):
            with self.subTest(date=date), self.assertRaises(GraphQLError):
                await preview_meal_plan(
                    self.database,
                    self.owner_id,
                    "2026-12-07",
                    "2026-12-13",
                    {
                        "date": date,
                        "meal": "dinner",
                        "recipe_id": str(self.own_recipe_id),
                    },
                )

    async def test_full_week_preview_returns_empty_list(self) -> None:
        self.database["meal_plan_entries"].documents.extend(
            {
                "owner_id": self.owner_id,
                "date": f"2026-12-{day:02}",
                "meal": meal,
            }
            for day in range(7, 14)
            for meal in ("breakfast", "lunch", "dinner", "dessert")
        )
        self.assertEqual(
            await preview_meal_plan(
                self.database, self.owner_id, "2026-12-07", "2026-12-13"
            ),
            [],
        )

    async def test_ai_response_is_validated_and_parsed(self) -> None:
        content = '{"assignments":[{"slot_index":0,"recipe_index":0}]}'
        client = _FakeOpenAiClient(content)
        preferences = {
            "breakfast_style": "sweet",
            "lunch_preference": "beef",
            "dinner_preference": "chicken",
            "allergies": ["peanut", "tree_nuts"],
            "dietary_pattern": "omnivore",
        }
        with (
            patch.object(settings, "openai_api_key", "test-key"),
            patch(
                "app.meal_planner.ai_service.AsyncOpenAI",
                return_value=client,
            ) as openai_client,
        ):
            assignments = await recommend_meal_plan(
                [{"date": "2026-12-08", "meal": "dinner"}],
                [
                    {
                        "id": "recipe-1",
                        "title": "Family pasta",
                        "ingredients": ["chicken breast", "pasta"],
                        "meal_type": "dinner",
                    }
                ],
                preferences,
            )

        self.assertEqual(
            assignments,
            [
                MealPlanAssignment(
                    date="2026-12-08",
                    meal="dinner",
                    recipe_id="recipe-1",
                )
            ],
        )
        self.assertEqual(
            openai_client.call_args.kwargs["api_key"],
            "test-key",
        )
        request = client.chat.completions.create.await_args.kwargs
        self.assertEqual(request["response_format"], {"type": "json_object"})
        request_data = json.loads(request["messages"][1]["content"])
        self.assertEqual(request_data["preferences"], preferences)
        self.assertEqual(
            request_data["recipes"][0]["ingredients"],
            ["chicken breast", "pasta"],
        )

    async def test_ai_generation_requires_server_api_key(self) -> None:
        with (
            patch.object(settings, "openai_api_key", None),
            patch("app.meal_planner.ai_service.AsyncOpenAI") as openai_client,
        ):
            with self.assertRaisesRegex(
                MealPlanGenerationError,
                "OPENAI_API_KEY",
            ):
                await recommend_meal_plan([], [])

        openai_client.assert_not_called()

    async def test_preview_mutation_returns_suggestions_without_saving(self) -> None:
        with (
            patch(
                "app.meal_planner.schema.get_database",
                return_value=self.database,
            ),
            patch(
                "app.meal_planner.schema.preview_meal_plan",
                new=AsyncMock(
                    return_value=[
                        {
                            "date": "2026-12-08",
                            "meal": "dinner",
                            "recipe_id": str(self.own_recipe_id),
                            "recipe_title": "Family pasta",
                            "prep_time_minutes": 25,
                            "servings": 3,
                            "image_url": None,
                        }
                    ]
                ),
            ) as preview_meal_plan_mock,
        ):
            result = await schema.execute(
                """
                mutation PreviewAiMealPlan(
                  $startDate: String!
                  $endDate: String!
                  $preferences: AiMealPlanPreferences
                ) {
                  previewAiMealPlan(
                    startDate: $startDate
                    endDate: $endDate
                    preferences: $preferences
                  ) {
                    date
                    meal
                    recipeId
                    recipeTitle
                    prepTimeMinutes
                    servings
                    imageUrl
                  }
                }
                """,
                variable_values={
                    "startDate": "2026-12-07",
                    "endDate": "2026-12-13",
                    "preferences": {
                        "breakfastStyle": "savory",
                        "lunchPreference": "fish",
                        "dinnerPreference": "beef",
                        "allergies": ["peanut", "sesame"],
                        "dietaryPattern": "omnivore",
                    },
                },
                context_value=SimpleNamespace(user={"sub": self.owner_id}),
            )

        self.assertIsNone(result.errors)
        preview_meal_plan_mock.assert_awaited_once_with(
            self.database,
            self.owner_id,
            "2026-12-07",
            "2026-12-13",
            None,
            {
                "breakfast_style": "savory",
                "lunch_preference": "fish",
                "dinner_preference": "beef",
                "allergies": ["peanut", "sesame"],
                "dietary_pattern": "omnivore",
            },
        )
        self.assertEqual(
            result.data["previewAiMealPlan"],
            [
                {
                    "date": "2026-12-08",
                    "meal": "dinner",
                    "recipeId": str(self.own_recipe_id),
                    "recipeTitle": "Family pasta",
                    "prepTimeMinutes": 25,
                    "servings": 3,
                    "imageUrl": None,
                }
            ],
        )
        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [self.existing_entry],
        )

    async def test_apply_plan_only_adds_accessible_matching_recipes(self) -> None:
        added_count = await apply_meal_plan(
            self.database,
            self.owner_id,
            "2026-12-07",
            "2026-12-13",
            [
                {
                    "date": "2026-12-08",
                    "meal": "dinner",
                    "recipe_id": str(self.own_recipe_id),
                },
                {
                    "date": "2026-12-09",
                    "meal": "dinner",
                    "recipe_id": str(self.saved_recipe_id),
                },
            ],
        )
        self.assertEqual(added_count, 2)
        self.assertEqual(
            len(self.database["meal_plan_entries"].documents),
            3,
        )

    async def test_apply_plan_rejects_mismatched_recipe_meal_type(self) -> None:
        with self.assertRaises(GraphQLError):
            await apply_meal_plan(
                self.database,
                self.owner_id,
                "2026-12-07",
                "2026-12-13",
                [
                    {
                        "date": "2026-12-08",
                        "meal": "lunch",
                        "recipe_id": str(self.own_recipe_id),
                    }
                ],
            )
        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [self.existing_entry],
        )

    async def test_apply_mutation_saves_only_after_confirmation(self) -> None:
        with patch(
            "app.meal_planner.schema.get_database",
            return_value=self.database,
        ):
            result = await schema.execute(
                """
                mutation ApplyAiMealPlan(
                  $startDate: String!
                  $endDate: String!
                  $assignments: [AiMealPlanSelection!]!
                ) {
                  applyAiMealPlan(
                    startDate: $startDate
                    endDate: $endDate
                    assignments: $assignments
                  )
                }
                """,
                variable_values={
                    "startDate": "2026-12-07",
                    "endDate": "2026-12-13",
                    "assignments": [
                        {
                            "date": "2026-12-08",
                            "meal": "dinner",
                            "recipeId": str(self.own_recipe_id),
                        }
                    ],
                },
                context_value=SimpleNamespace(user={"sub": self.owner_id}),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(result.data, {"applyAiMealPlan": 1})
        self.assertEqual(
            len(self.database["meal_plan_entries"].documents),
            2,
        )

    async def test_graphql_preview_returns_generation_errors_cleanly(self) -> None:
        with (
            patch(
                "app.meal_planner.schema.get_database",
                return_value=self.database,
            ),
            patch(
                "app.meal_planner.schema.preview_meal_plan",
                new=AsyncMock(
                    side_effect=MealPlanGenerationError(
                        "AI meal planning is not configured."
                    )
                ),
            ),
        ):
            result = await schema.execute(
                """
                mutation PreviewAiMealPlan($startDate: String!, $endDate: String!) {
                  previewAiMealPlan(startDate: $startDate, endDate: $endDate) {
                    date
                  }
                }
                """,
                variable_values={
                    "startDate": "2026-12-07",
                    "endDate": "2026-12-13",
                },
                context_value=SimpleNamespace(user={"sub": self.owner_id}),
            )

        self.assertIsNotNone(result.errors)
        self.assertEqual(
            result.errors[0].extensions["code"],
            "MEAL_PLAN_GENERATION_FAILED",
        )
        self.assertEqual(
            result.errors[0].message,
            "AI meal planning is not configured.",
        )


class _FakeOpenAiClient:
    def __init__(self, content: str) -> None:
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(
                create=AsyncMock(
                    return_value=SimpleNamespace(
                        choices=[
                            SimpleNamespace(
                                message=SimpleNamespace(content=content)
                            )
                        ]
                    )
                )
            )
        )

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, traceback):
        return None
