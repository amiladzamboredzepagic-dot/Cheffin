from datetime import date, datetime, timedelta, timezone
from typing import Any

from bson import ObjectId
from graphql import GraphQLError
from pymongo.errors import DuplicateKeyError

from app.meal_planner.ai_service import (
    MealPlanGenerationError,
    recommend_meal_plan,
)
from app.meal_planner.preferences import (
    MEAL_PLAN_ALLERGY_OPTIONS,
    MEAL_PLAN_PREFERENCE_OPTIONS,
)

MEAL_TYPES = frozenset({"breakfast", "lunch", "dinner", "dessert"})
MEAL_PLAN_PREFERENCE_VALUES = {
    key: frozenset(values)
    for key, values in MEAL_PLAN_PREFERENCE_OPTIONS.items()
}
DIETARY_PATTERN_RECIPE_TAGS = {
    "vegetarian": frozenset({"vegetarian", "vegan"}),
    "vegan": frozenset({"vegan"}),
}
MEAL_PLAN_ALLERGY_VALUES = frozenset(MEAL_PLAN_ALLERGY_OPTIONS)


def parse_plan_date(value: str) -> date:
    try:
        parsed = date.fromisoformat(value)
    except ValueError as error:
        raise GraphQLError(
            "Date must use the YYYY-MM-DD format",
            extensions={"code": "BAD_USER_INPUT"},
        ) from error

    if parsed.isoformat() != value:
        raise GraphQLError(
            "Date must use the YYYY-MM-DD format",
            extensions={"code": "BAD_USER_INPUT"},
        )
    return parsed


def validate_meal_type(meal: str) -> None:
    if meal not in MEAL_TYPES:
        raise GraphQLError(
            "Unsupported meal type",
            extensions={"code": "BAD_USER_INPUT"},
        )


def validate_recipe_access(
    recipe: dict[str, Any] | None,
    owner_id: str,
) -> dict[str, Any]:
    if recipe is None:
        raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

    if recipe.get("owner_id") == owner_id:
        return recipe

    if recipe.get("is_private", True):
        raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})
    return recipe


async def add_meal_to_plan(
    database: Any,
    owner_id: str,
    date_value: str,
    meal: str,
    recipe_id: str,
) -> None:
    plan_date = parse_plan_date(date_value)
    validate_meal_type(meal)
    if not ObjectId.is_valid(recipe_id):
        raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

    recipe_object_id = ObjectId(recipe_id)
    recipe = await database["recipes"].find_one({"_id": recipe_object_id})
    recipe = validate_recipe_access(recipe, owner_id)

    if recipe.get("owner_id") != owner_id:
        saved_recipe = await database["saved_recipes"].find_one(
            {"owner_id": owner_id, "recipe_id": recipe_object_id}
        )
        if saved_recipe is None:
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

    stored_date = plan_date.isoformat()
    now = datetime.now(timezone.utc)
    await database["meal_plan_entries"].update_one(
        {"owner_id": owner_id, "date": stored_date, "meal": meal},
        {
            "$set": {
                "recipe_id": recipe_object_id,
                "updated_at": now,
            },
            "$setOnInsert": {
                "owner_id": owner_id,
                "date": stored_date,
                "meal": meal,
                "created_at": now,
            },
        },
        upsert=True,
    )


async def remove_meal_from_plan(
    database: Any,
    owner_id: str,
    date_value: str,
    meal: str,
) -> None:
    plan_date = parse_plan_date(date_value)
    validate_meal_type(meal)
    await database["meal_plan_entries"].delete_one(
        {
            "owner_id": owner_id,
            "date": plan_date.isoformat(),
            "meal": meal,
        }
    )


async def clear_meal_plan(
    database: Any,
    owner_id: str,
    start_date: str,
    end_date: str,
) -> int:
    start = parse_plan_date(start_date)
    end = parse_plan_date(end_date)
    if end < start or end - start > timedelta(days=41):
        raise GraphQLError(
            "Clear range must contain between 1 and 42 days",
            extensions={"code": "BAD_USER_INPUT"},
        )
    result = await database["meal_plan_entries"].delete_many(
        {
            "owner_id": owner_id,
            "date": {"$gte": start.isoformat(), "$lte": end.isoformat()},
        }
    )
    return result.deleted_count


def validate_meal_plan_preferences(
    preferences: dict[str, Any] | None,
) -> dict[str, Any] | None:
    if preferences is None:
        return None

    selected_preferences: dict[str, Any] = {}
    for key, value in preferences.items():
        if key == "allergies":
            if value is None:
                continue
            if not isinstance(value, list) or any(
                not isinstance(allergy, str)
                or allergy not in MEAL_PLAN_ALLERGY_VALUES
                for allergy in value
            ):
                raise GraphQLError(
                    "Unsupported meal plan allergy",
                    extensions={"code": "BAD_USER_INPUT"},
                )
            if value:
                selected_preferences[key] = list(dict.fromkeys(value))
            continue

        if key not in MEAL_PLAN_PREFERENCE_VALUES or (
            value is not None
            and (
                not isinstance(value, str)
                or value not in MEAL_PLAN_PREFERENCE_VALUES[key]
            )
        ):
            raise GraphQLError(
                "Unsupported meal plan preference",
                extensions={"code": "BAD_USER_INPUT"},
            )
        if value is not None:
            selected_preferences[key] = value
    return selected_preferences or None


def _matches_dietary_pattern(
    recipe: dict[str, Any],
    dietary_pattern: str | None,
) -> bool:
    if dietary_pattern is None:
        return True
    allowed_tags = DIETARY_PATTERN_RECIPE_TAGS.get(dietary_pattern)
    if allowed_tags is None:
        return True
    recipe_tags = recipe.get("dietary_preferences") or []
    return any(
        isinstance(tag, str) and tag.casefold() in allowed_tags
        for tag in recipe_tags
    )


async def get_meal_plan(
    database: Any,
    owner_id: str,
    start_date: str,
    end_date: str,
) -> list[dict[str, Any]]:
    start = parse_plan_date(start_date)
    end = parse_plan_date(end_date)
    if start > end:
        raise GraphQLError(
            "Start date must not be after end date",
            extensions={"code": "BAD_USER_INPUT"},
        )

    cursor = database["meal_plan_entries"].find(
        {
            "owner_id": owner_id,
            "date": {"$gte": start.isoformat(), "$lte": end.isoformat()},
        }
    )
    entries = [entry async for entry in cursor]
    entries.sort(key=lambda entry: (entry["date"], entry["meal"]))

    meals = []
    for entry in entries:
        recipe = await database["recipes"].find_one(
            {"_id": entry["recipe_id"]}
        )
        if recipe is None:
            raise GraphQLError(
                "A recipe in this meal plan no longer exists",
                extensions={"code": "MEAL_PLAN_RECIPE_MISSING"},
            )
        meals.append(
            {
                "date": entry["date"],
                "meal": entry["meal"],
                "recipe": recipe,
            }
        )
    return meals


async def preview_meal_plan(
    database: Any,
    owner_id: str,
    start_date: str,
    end_date: str,
    replacement: dict[str, Any] | None = None,
    preferences: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    selected_preferences = validate_meal_plan_preferences(preferences)
    start = parse_plan_date(start_date)
    end = parse_plan_date(end_date)
    if end - start != timedelta(days=6):
        raise GraphQLError(
            "AI meal plans must cover exactly one week",
            extensions={"code": "BAD_USER_INPUT"},
        )
    if replacement is not None:
        replacement_date = parse_plan_date(replacement["date"])
        validate_meal_type(replacement["meal"])
        replacement_recipe_id = replacement.get("recipe_id")
        if not start <= replacement_date <= end or (
            replacement_recipe_id is not None
            and not ObjectId.is_valid(replacement_recipe_id)
        ):
            raise GraphQLError(
                "Invalid replacement slot or recipe",
                extensions={"code": "BAD_USER_INPUT"},
            )

    entries_collection = database["meal_plan_entries"]
    existing_entries = [
        entry
        async for entry in entries_collection.find(
            {
                "owner_id": owner_id,
                "date": {"$gte": start.isoformat(), "$lte": end.isoformat()},
            }
        )
    ]
    occupied_slots = {
        (entry["date"], entry["meal"]) for entry in existing_entries
    }
    empty_slots = [
        {"date": (start + timedelta(days=offset)).isoformat(), "meal": meal}
        for offset in range(7)
        for meal in sorted(MEAL_TYPES)
        if (
            (start + timedelta(days=offset)).isoformat(),
            meal,
        )
        not in occupied_slots
    ]
    if replacement is not None:
        empty_slots = [
            slot
            for slot in empty_slots
            if slot["date"] == replacement["date"]
            and slot["meal"] == replacement["meal"]
        ]
        if not empty_slots:
            raise GraphQLError(
                "The replacement slot is no longer empty",
                extensions={"code": "BAD_USER_INPUT"},
            )
    if not empty_slots:
        return []

    recipe_projection = {
        "title": 1,
        "ingredients": 1,
        "meal_type": 1,
        "dietary_preferences": 1,
        "cuisine": 1,
        "prep_time_minutes": 1,
        "servings": 1,
        "image_url": 1,
        "is_private": 1,
        "owner_id": 1,
    }
    recipes_collection = database["recipes"]
    recipes_by_id: dict[str, dict[str, Any]] = {}
    owned_recipes = recipes_collection.find(
        {"owner_id": owner_id},
        recipe_projection,
    )
    async for recipe in owned_recipes:
        recipes_by_id[str(recipe["_id"])] = recipe

    saved_documents = database["saved_recipes"].find({"owner_id": owner_id})
    async for saved_document in saved_documents:
        recipe = await recipes_collection.find_one(
            {
                "_id": saved_document["recipe_id"],
                "is_private": False,
            }
        )
        if recipe is not None:
            recipes_by_id[str(recipe["_id"])] = recipe

    if replacement is not None:
        replacement_recipe_id = replacement.get("recipe_id")
        if replacement_recipe_id is not None:
            recipes_by_id.pop(replacement_recipe_id, None)

    dietary_pattern = (
        selected_preferences.get("dietary_pattern")
        if selected_preferences is not None
        else None
    )
    candidate_recipes_by_id = {
        recipe_id: recipe
        for recipe_id, recipe in recipes_by_id.items()
        if _matches_dietary_pattern(recipe, dietary_pattern)
    }
    if replacement is not None and not any(
        recipe.get("meal_type") == replacement["meal"]
        for recipe in candidate_recipes_by_id.values()
    ):
        return []

    meal_types_with_recipes = {
        recipe.get("meal_type") for recipe in candidate_recipes_by_id.values()
    }
    eligible_slots = [
        slot for slot in empty_slots if slot["meal"] in meal_types_with_recipes
    ]
    if not eligible_slots:
        return []

    candidate_ids_by_meal: dict[str, set[str]] = {
        meal: {
            recipe_id
            for recipe_id, recipe in candidate_recipes_by_id.items()
            if recipe.get("meal_type") == meal
        }
        for meal in MEAL_TYPES
    }
    model_recipes = [
        {
            "id": recipe_id,
            "title": recipe.get("title", ""),
            "ingredients": recipe.get("ingredients") or [],
            "meal_type": recipe.get("meal_type", ""),
            "dietary_preferences": recipe.get("dietary_preferences") or [],
            "cuisine": recipe.get("cuisine"),
            "prep_time_minutes": recipe.get("prep_time_minutes"),
        }
        for recipe_id, recipe in candidate_recipes_by_id.items()
    ]
    assignments = await recommend_meal_plan(
        eligible_slots,
        model_recipes,
        selected_preferences,
    )

    eligible_slot_keys = {
        (slot["date"], slot["meal"]) for slot in eligible_slots
    }
    assignment_keys: set[tuple[str, str]] = set()
    for assignment in assignments:
        slot_key = (assignment.date, assignment.meal)
        if (
            slot_key not in eligible_slot_keys
            or slot_key in assignment_keys
            or assignment.recipe_id not in candidate_ids_by_meal[assignment.meal]
        ):
            raise MealPlanGenerationError(
                "The AI returned a meal plan containing an unavailable recipe or slot."
            )
        assignment_keys.add(slot_key)

    if assignment_keys != eligible_slot_keys:
        raise MealPlanGenerationError(
            "The AI returned an incomplete meal plan. Please try again."
        )

    return [
        {
            "date": assignment.date,
            "meal": assignment.meal,
            "recipe_id": assignment.recipe_id,
            "recipe_title": recipes_by_id[assignment.recipe_id]["title"],
            "prep_time_minutes": recipes_by_id[assignment.recipe_id].get(
                "prep_time_minutes", 0
            ),
            "servings": recipes_by_id[assignment.recipe_id].get("servings", 0),
            "image_url": recipes_by_id[assignment.recipe_id].get("image_url"),
        }
        for assignment in assignments
    ]


async def apply_meal_plan(
    database: Any,
    owner_id: str,
    start_date: str,
    end_date: str,
    assignments: list[dict[str, str]],
) -> int:
    start = parse_plan_date(start_date)
    end = parse_plan_date(end_date)
    if end - start != timedelta(days=6):
        raise GraphQLError(
            "AI meal plans must cover exactly one week",
            extensions={"code": "BAD_USER_INPUT"},
        )
    if not assignments or len(assignments) > 7 * len(MEAL_TYPES):
        raise GraphQLError(
            "Meal plan must include between 1 and 28 assignments",
            extensions={"code": "BAD_USER_INPUT"},
        )

    recipes_collection = database["recipes"]
    selections: list[tuple[str, str, ObjectId]] = []
    selected_slots: set[tuple[str, str]] = set()
    for assignment in assignments:
        plan_date = parse_plan_date(assignment["date"])
        meal = assignment["meal"]
        recipe_id = assignment["recipe_id"]
        validate_meal_type(meal)
        if plan_date < start or plan_date > end:
            raise GraphQLError(
                "Meal assignment date is outside the selected week",
                extensions={"code": "BAD_USER_INPUT"},
            )
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError(
                "Recipe not found",
                extensions={"code": "NOT_FOUND"},
            )

        slot = (plan_date.isoformat(), meal)
        if slot in selected_slots:
            raise GraphQLError(
                "Meal plan contains duplicate slots",
                extensions={"code": "BAD_USER_INPUT"},
            )
        selected_slots.add(slot)

        recipe_object_id = ObjectId(recipe_id)
        recipe = await recipes_collection.find_one({"_id": recipe_object_id})
        recipe = validate_recipe_access(recipe, owner_id)
        if recipe.get("owner_id") != owner_id:
            saved_recipe = await database["saved_recipes"].find_one(
                {"owner_id": owner_id, "recipe_id": recipe_object_id}
            )
            if saved_recipe is None:
                raise GraphQLError(
                    "Recipe not found",
                    extensions={"code": "NOT_FOUND"},
                )
        if recipe.get("meal_type") != meal:
            raise GraphQLError(
                "Recipe meal type does not match the selected slot",
                extensions={"code": "BAD_USER_INPUT"},
            )
        selections.append((plan_date.isoformat(), meal, recipe_object_id))

    now = datetime.now(timezone.utc)
    added_count = 0
    for date_value, meal, recipe_object_id in selections:
        try:
            result = await database["meal_plan_entries"].update_one(
                {
                    "owner_id": owner_id,
                    "date": date_value,
                    "meal": meal,
                },
                {
                    "$setOnInsert": {
                        "owner_id": owner_id,
                        "date": date_value,
                        "meal": meal,
                        "recipe_id": recipe_object_id,
                        "created_at": now,
                        "updated_at": now,
                    }
                },
                upsert=True,
            )
        except DuplicateKeyError:
            continue
        if result.upserted_id is not None:
            added_count += 1
    return added_count
