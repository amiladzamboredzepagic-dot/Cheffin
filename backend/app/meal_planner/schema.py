from base64 import b64encode
from typing import Any

import strawberry
from graphql import GraphQLError
from app.db.database import get_database
from app.meal_planner.service import (
    add_meal_to_plan,
    apply_meal_plan,
    clear_meal_plan,
    get_meal_plan,
    preview_meal_plan,
    remove_meal_from_plan,
)
from app.meal_planner.preferences import get_ai_meal_plan_preference_data
from app.meal_planner.ai_service import MealPlanGenerationError
from app.recipes.schema import require_owner_id


@strawberry.type
class PlannedMealRecipe:
    id: str
    title: str
    prep_time_minutes: int
    servings: int
    image_url: str | None
    photo_content_type: str | None
    photo_base64: str | None


@strawberry.type
class PlannedMeal:
    date: str
    meal: str
    recipe: PlannedMealRecipe


@strawberry.type
class AiMealPlanSuggestion:
    date: str
    meal: str
    recipe_id: str
    recipe_title: str
    prep_time_minutes: int
    servings: int
    image_url: str | None


@strawberry.type
class AiMealPlanPreferenceOption:
    value: str
    label: str


@strawberry.type
class AiMealPlanPreferenceOptions:
    title: str
    dialog_description: str
    description: str
    breakfast_label: str
    lunch_label: str
    dinner_label: str
    allergies_label: str
    allergies_none_label: str
    allergy_safety_note: str
    dietary_pattern_label: str
    none_label: str
    breakfast_styles: list[AiMealPlanPreferenceOption]
    protein_preferences: list[AiMealPlanPreferenceOption]
    allergies: list[AiMealPlanPreferenceOption]
    dietary_patterns: list[AiMealPlanPreferenceOption]


@strawberry.input
class AiMealPlanSelection:
    date: str
    meal: str
    recipe_id: str


@strawberry.input
class AiMealPlanReplacement:
    date: str
    meal: str
    recipe_id: str | None = None


@strawberry.input
class AiMealPlanPreferences:
    breakfast_style: str | None = None
    lunch_preference: str | None = None
    dinner_preference: str | None = None
    allergies: list[str] | None = None
    dietary_pattern: str | None = None


def ai_meal_plan_preferences_input_data(
    preferences: AiMealPlanPreferences,
) -> dict[str, Any]:
    return {
        key: value
        for key, value in {
            "breakfast_style": preferences.breakfast_style,
            "lunch_preference": preferences.lunch_preference,
            "dinner_preference": preferences.dinner_preference,
            "allergies": preferences.allergies,
            "dietary_pattern": preferences.dietary_pattern,
        }.items()
        if value is not None
    }


def to_planned_meal(entry: dict[str, Any]) -> PlannedMeal:
    recipe = entry["recipe"]
    photo = recipe.get("photo")
    return PlannedMeal(
        date=entry["date"],
        meal=entry["meal"],
        recipe=PlannedMealRecipe(
            id=str(recipe["_id"]),
            title=recipe["title"],
            prep_time_minutes=recipe["prep_time_minutes"],
            servings=recipe["servings"],
            image_url=recipe.get("image_url"),
            photo_content_type=photo["content_type"] if photo else None,
            photo_base64=(
                b64encode(photo["data"]).decode("ascii") if photo else None
            ),
        ),
    )


@strawberry.type
class MealPlannerQuery:
    @strawberry.field
    def ai_meal_plan_preference_options(
        self,
        language: str,
    ) -> AiMealPlanPreferenceOptions:
        data = get_ai_meal_plan_preference_data(language)
        return AiMealPlanPreferenceOptions(
            title=data["title"],
            dialog_description=data["dialog_description"],
            description=data["description"],
            breakfast_label=data["breakfast_label"],
            lunch_label=data["lunch_label"],
            dinner_label=data["dinner_label"],
            allergies_label=data["allergies_label"],
            allergies_none_label=data["allergies_none_label"],
            allergy_safety_note=data["allergy_safety_note"],
            dietary_pattern_label=data["dietary_pattern_label"],
            none_label=data["none_label"],
            breakfast_styles=[
                AiMealPlanPreferenceOption(**option)
                for option in data["breakfast_styles"]
            ],
            protein_preferences=[
                AiMealPlanPreferenceOption(**option)
                for option in data["protein_preferences"]
            ],
            allergies=[
                AiMealPlanPreferenceOption(**option)
                for option in data["allergies"]
            ],
            dietary_patterns=[
                AiMealPlanPreferenceOption(**option)
                for option in data["dietary_patterns"]
            ],
        )

    @strawberry.field
    async def my_meal_plan(
        self,
        info: strawberry.Info,
        start_date: str,
        end_date: str,
    ) -> list[PlannedMeal]:
        owner_id = require_owner_id(info)
        entries = await get_meal_plan(
            get_database(),
            owner_id,
            start_date,
            end_date,
        )
        return [to_planned_meal(entry) for entry in entries]


@strawberry.type
class MealPlannerMutation:
    @strawberry.mutation
    async def preview_ai_meal_plan(
        self,
        info: strawberry.Info,
        start_date: str,
        end_date: str,
        replacement: AiMealPlanReplacement | None = None,
        preferences: AiMealPlanPreferences | None = None,
    ) -> list[AiMealPlanSuggestion]:
        owner_id = require_owner_id(info)
        try:
            suggestions = await preview_meal_plan(
                get_database(),
                owner_id,
                start_date,
                end_date,
                (
                    {
                        "date": replacement.date,
                        "meal": replacement.meal,
                        "recipe_id": replacement.recipe_id,
                    }
                    if replacement is not None
                    else None
                ),
                (
                    ai_meal_plan_preferences_input_data(preferences)
                    if preferences is not None
                    else None
                ),
            )
        except MealPlanGenerationError as error:
            raise GraphQLError(
                str(error),
                extensions={"code": "MEAL_PLAN_GENERATION_FAILED"},
            ) from error
        return [
            AiMealPlanSuggestion(
                date=suggestion["date"],
                meal=suggestion["meal"],
                recipe_id=suggestion["recipe_id"],
                recipe_title=suggestion["recipe_title"],
                prep_time_minutes=suggestion["prep_time_minutes"],
                servings=suggestion["servings"],
                image_url=suggestion["image_url"],
            )
            for suggestion in suggestions
        ]

    @strawberry.mutation
    async def apply_ai_meal_plan(
        self,
        info: strawberry.Info,
        start_date: str,
        end_date: str,
        assignments: list[AiMealPlanSelection],
    ) -> int:
        owner_id = require_owner_id(info)
        return await apply_meal_plan(
            get_database(),
            owner_id,
            start_date,
            end_date,
            [
                {
                    "date": assignment.date,
                    "meal": assignment.meal,
                    "recipe_id": assignment.recipe_id,
                }
                for assignment in assignments
            ],
        )

    @strawberry.mutation
    async def add_meal_to_plan(
        self,
        info: strawberry.Info,
        date: str,
        meal: str,
        recipe_id: str,
    ) -> bool:
        owner_id = require_owner_id(info)
        await add_meal_to_plan(
            get_database(),
            owner_id,
            date,
            meal,
            recipe_id,
        )
        return True

    @strawberry.mutation
    async def remove_meal_from_plan(
        self,
        info: strawberry.Info,
        date: str,
        meal: str,
    ) -> bool:
        owner_id = require_owner_id(info)
        await remove_meal_from_plan(
            get_database(),
            owner_id,
            date,
            meal,
        )
        return True

    @strawberry.mutation
    async def clear_meal_plan(
        self,
        info: strawberry.Info,
        start_date: str,
        end_date: str,
    ) -> int:
        owner_id = require_owner_id(info)
        return await clear_meal_plan(
            get_database(), owner_id, start_date, end_date
        )
