import unittest
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId

from app.graphql.schema import schema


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

    async def find_one(self, query: dict) -> dict | None:
        return next(
            (
                document
                for document in self.documents
                if all(document.get(key) == value for key, value in query.items())
            ),
            None,
        )

    def find(self, query: dict) -> FakeCursor:
        date_filter = query.get("date", {})
        return FakeCursor(
            [
                document
                for document in self.documents
                if document.get("owner_id") == query.get("owner_id")
                and date_filter.get("$gte", document.get("date"))
                <= document.get("date")
                <= date_filter.get("$lte", document.get("date"))
            ]
        )

    async def update_one(
        self,
        query: dict,
        update: dict,
        upsert: bool = False,
    ) -> SimpleNamespace:
        document = await self.find_one(query)
        if document is None:
            if not upsert:
                return SimpleNamespace(matched_count=0, upserted_id=None)
            document = {"_id": ObjectId(), **update.get("$setOnInsert", {})}
            self.documents.append(document)
        document.update(update.get("$set", {}))
        return SimpleNamespace(matched_count=1, upserted_id=None)

    async def delete_many(self, query: dict) -> SimpleNamespace:
        date_filter = query.get("date", {})
        matches = [
            document
            for document in self.documents
            if all(
                document.get(key) == value
                for key, value in query.items()
                if key != "date"
            )
            and date_filter.get("$gte", document.get("date"))
            <= document.get("date")
            <= date_filter.get("$lte", document.get("date"))
        ]
        self.documents[:] = [
            document for document in self.documents if document not in matches
        ]
        return SimpleNamespace(deleted_count=len(matches))

    async def delete_one(self, query: dict) -> SimpleNamespace:
        for index, document in enumerate(self.documents):
            if all(document.get(key) == value for key, value in query.items()):
                self.documents.pop(index)
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)


class FakeDatabase:
    def __init__(self, recipes: list[dict], saved_recipes: list[dict]) -> None:
        self.collections = {
            "recipes": FakeCollection(recipes),
            "saved_recipes": FakeCollection(saved_recipes),
            "meal_plan_entries": FakeCollection(),
        }

    def __getitem__(self, collection_name: str) -> FakeCollection:
        return self.collections[collection_name]


class MealPlannerTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.owner_id = "user-1"
        self.own_recipe_id = ObjectId()
        self.saved_recipe_id = ObjectId()
        self.own_recipe = {
            "_id": self.own_recipe_id,
            "owner_id": self.owner_id,
            "title": "Family pasta",
            "prep_time_minutes": 25,
            "servings": 3,
            "image_url": "https://example.test/pasta.png",
            "photo": None,
            "is_private": True,
        }
        self.saved_recipe = {
            "_id": self.saved_recipe_id,
            "owner_id": "user-2",
            "title": "Tomato soup",
            "prep_time_minutes": 20,
            "servings": 2,
            "image_url": None,
            "photo": None,
            "is_private": False,
        }
        self.database = FakeDatabase(
            [self.own_recipe, self.saved_recipe],
            [{"owner_id": self.owner_id, "recipe_id": self.saved_recipe_id}],
        )
        self.context = SimpleNamespace(user={"sub": self.owner_id})

    async def execute_add(
        self,
        date: str = "2026-12-10",
        meal: str = "dinner",
        recipe_id: ObjectId | None = None,
    ):
        return await schema.execute(
            """
            mutation AddMeal($date: String!, $meal: String!, $recipeId: String!) {
              addMealToPlan(date: $date, meal: $meal, recipeId: $recipeId)
            }
            """,
            variable_values={
                "date": date,
                "meal": meal,
                "recipeId": str(recipe_id or self.own_recipe_id),
            },
            context_value=self.context,
        )

    async def execute_remove(
        self,
        date: str = "2026-12-10",
        meal: str = "dinner",
    ):
        return await schema.execute(
            """
            mutation RemoveMeal($date: String!, $meal: String!) {
              removeMealFromPlan(date: $date, meal: $meal)
            }
            """,
            variable_values={"date": date, "meal": meal},
            context_value=self.context,
        )

    async def execute_clear(
        self,
        start_date: str = "2026-12-07",
        end_date: str = "2026-12-13",
        context: SimpleNamespace | None = None,
    ):
        return await schema.execute(
            """
            mutation ClearMealPlan($startDate: String!, $endDate: String!) {
              clearMealPlan(startDate: $startDate, endDate: $endDate)
            }
            """,
            variable_values={"startDate": start_date, "endDate": end_date},
            context_value=context if context is not None else self.context,
        )

    async def test_add_and_replace_meal_and_list_date_range(self) -> None:
        with patch(
            "app.meal_planner.schema.get_database",
            return_value=self.database,
        ):
            first = await self.execute_add()
            replacement = await self.execute_add(recipe_id=self.saved_recipe_id)
            self.database["meal_plan_entries"].documents.extend(
                [
                    {
                        "_id": ObjectId(),
                        "owner_id": "user-2",
                        "date": "2026-12-10",
                        "meal": "breakfast",
                        "recipe_id": self.own_recipe_id,
                    },
                    {
                        "_id": ObjectId(),
                        "owner_id": self.owner_id,
                        "date": "2027-01-01",
                        "meal": "breakfast",
                        "recipe_id": self.own_recipe_id,
                    },
                ]
            )
            listed = await schema.execute(
                """
                query MyMealPlan($startDate: String!, $endDate: String!) {
                  myMealPlan(startDate: $startDate, endDate: $endDate) {
                    date
                    meal
                    recipe {
                      id
                      title
                      prepTimeMinutes
                      servings
                      imageUrl
                      photoContentType
                      photoBase64
                    }
                  }
                }
                """,
                variable_values={
                    "startDate": "2026-12-01",
                    "endDate": "2026-12-31",
                },
                context_value=self.context,
            )

        self.assertIsNone(first.errors)
        self.assertIs(first.data["addMealToPlan"], True)
        self.assertIsNone(replacement.errors)
        same_slot_entries = [
            entry
            for entry in self.database["meal_plan_entries"].documents
            if entry["owner_id"] == self.owner_id
            and entry["date"] == "2026-12-10"
            and entry["meal"] == "dinner"
        ]
        self.assertEqual(len(same_slot_entries), 1)
        self.assertIsNone(listed.errors)
        self.assertEqual(
            listed.data["myMealPlan"],
            [
                {
                    "date": "2026-12-10",
                    "meal": "dinner",
                    "recipe": {
                        "id": str(self.saved_recipe_id),
                        "title": "Tomato soup",
                        "prepTimeMinutes": 20,
                        "servings": 2,
                        "imageUrl": None,
                        "photoContentType": None,
                        "photoBase64": None,
                    },
                }
            ],
        )

    async def test_rejects_invalid_meals_dates_and_unavailable_recipes(self) -> None:
        private_foreign_recipe = {
            **self.own_recipe,
            "_id": ObjectId(),
            "owner_id": "user-2",
        }
        unsaved_public_recipe = {
            **self.saved_recipe,
            "_id": ObjectId(),
        }
        self.database["recipes"].documents.extend(
            [private_foreign_recipe, unsaved_public_recipe]
        )

        with patch(
            "app.meal_planner.schema.get_database",
            return_value=self.database,
        ):
            invalid_date = await self.execute_add(date="2026-02-30")
            invalid_meal = await self.execute_add(meal="snack")
            private_recipe = await self.execute_add(
                recipe_id=private_foreign_recipe["_id"]
            )
            unsaved_recipe = await self.execute_add(
                recipe_id=unsaved_public_recipe["_id"]
            )

        for result in (invalid_date, invalid_meal):
            self.assertIsNotNone(result.errors)
            self.assertEqual(result.errors[0].extensions["code"], "BAD_USER_INPUT")
        for result in (private_recipe, unsaved_recipe):
            self.assertIsNotNone(result.errors)
            self.assertEqual(result.errors[0].extensions["code"], "NOT_FOUND")
        self.assertEqual(self.database["meal_plan_entries"].documents, [])

    async def test_removes_only_the_current_owners_meal_from_the_slot(self) -> None:
        other_owner_entry = {
            "_id": ObjectId(),
            "owner_id": "user-2",
            "date": "2026-12-10",
            "meal": "dinner",
            "recipe_id": self.saved_recipe_id,
        }
        same_owner_other_meal = {
            "_id": ObjectId(),
            "owner_id": self.owner_id,
            "date": "2026-12-10",
            "meal": "lunch",
            "recipe_id": self.own_recipe_id,
        }
        target_entry = {
            "_id": ObjectId(),
            "owner_id": self.owner_id,
            "date": "2026-12-10",
            "meal": "dinner",
            "recipe_id": self.own_recipe_id,
        }
        self.database["meal_plan_entries"].documents.extend(
            [other_owner_entry, same_owner_other_meal, target_entry]
        )

        with patch(
            "app.meal_planner.schema.get_database",
            return_value=self.database,
        ):
            result = await self.execute_remove()

        self.assertIsNone(result.errors)
        self.assertIs(result.data["removeMealFromPlan"], True)
        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [other_owner_entry, same_owner_other_meal],
        )

    async def test_remove_rejects_invalid_date_and_meal(self) -> None:
        with patch(
            "app.meal_planner.schema.get_database",
            return_value=self.database,
        ):
            invalid_date = await self.execute_remove(date="2026-02-30")
            invalid_meal = await self.execute_remove(meal="snack")

        for result in (invalid_date, invalid_meal):
            self.assertIsNotNone(result.errors)
            self.assertEqual(result.errors[0].extensions["code"], "BAD_USER_INPUT")

    async def test_clear_only_removes_current_owners_entries_in_inclusive_range(self) -> None:
        entries = [
            {"owner_id": owner, "date": date, "meal": "dinner"}
            for owner, date in [
                (self.owner_id, "2026-12-06"),
                (self.owner_id, "2026-12-07"),
                (self.owner_id, "2026-12-13"),
                (self.owner_id, "2026-12-14"),
                ("user-2", "2026-12-10"),
            ]
        ]
        self.database["meal_plan_entries"].documents.extend(entries)
        with patch(
            "app.meal_planner.schema.get_database", return_value=self.database
        ):
            result = await self.execute_clear()

        self.assertIsNone(result.errors)
        self.assertEqual(result.data, {"clearMealPlan": 2})
        self.assertEqual(
            self.database["meal_plan_entries"].documents,
            [entries[0], entries[3], entries[4]],
        )
        self.assertEqual(
            self.database["recipes"].documents, [self.own_recipe, self.saved_recipe]
        )
        self.assertEqual(len(self.database["saved_recipes"].documents), 1)

    async def test_clear_rejects_invalid_ranges_and_unauthenticated_requests(self) -> None:
        entry = {"owner_id": self.owner_id, "date": "2026-12-10", "meal": "dinner"}
        self.database["meal_plan_entries"].documents.append(entry)
        with patch(
            "app.meal_planner.schema.get_database", return_value=self.database
        ):
            invalid_date = await self.execute_clear(start_date="2026-02-30")
            reversed_range = await self.execute_clear(
                start_date="2026-12-14", end_date="2026-12-07"
            )
            too_long = await self.execute_clear(
                start_date="2026-12-01", end_date="2027-01-12"
            )
            unauthorized = await self.execute_clear(context=SimpleNamespace(user=None))

        for result in (invalid_date, reversed_range, too_long):
            self.assertIsNotNone(result.errors)
            self.assertEqual(result.errors[0].extensions["code"], "BAD_USER_INPUT")
        self.assertIsNotNone(unauthorized.errors)
        self.assertEqual(self.database["meal_plan_entries"].documents, [entry])

    async def test_clear_accepts_42_day_month_grid_and_empty_result(self) -> None:
        with patch(
            "app.meal_planner.schema.get_database", return_value=self.database
        ):
            result = await self.execute_clear("2026-11-30", "2027-01-10")
        self.assertIsNone(result.errors)
        self.assertEqual(result.data, {"clearMealPlan": 0})


if __name__ == "__main__":
    unittest.main()
