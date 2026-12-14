from datetime import date, datetime, timezone
from typing import Any

from bson import ObjectId
from graphql import GraphQLError

MEAL_TYPES = frozenset({"breakfast", "lunch", "dinner", "dessert"})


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
