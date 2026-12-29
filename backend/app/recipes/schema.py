from base64 import b64encode
from datetime import datetime, timezone
import re
from typing import Any

import strawberry
from bson import Binary, ObjectId
from graphql import GraphQLError
from pydantic import ValidationError
from pymongo.errors import DuplicateKeyError

from app.db.database import get_database
from app.graphql.auth import require_auth
from app.graphql.social_types import SocialUser, get_social_users
from app.recipes.metadata import (
    RECIPE_CUISINES,
    RECIPE_DIETARY_PREFERENCES,
    RECIPE_DIFFICULTIES,
)
from app.recipes.nutrition import estimate_recipe_nutrition
from app.recipes.models import (
    CollectionCreateData,
    CuisineCreateData,
    DietaryPreferenceCreateData,
    RecipeCreateData,
    RecipeNutritionData,
)


def require_owner_id(info: strawberry.Info) -> str:
    user = require_auth(info)
    owner_id = user.get("sub")
    if not isinstance(owner_id, str) or not owner_id:
        raise GraphQLError("401: Unauthorized")
    return owner_id


async def get_collection_names(database: Any, owner_id: str) -> dict[str, str]:
    cursor = database["collections"].find({"owner_id": owner_id})
    return {
        str(document["_id"]): document["name"]
        async for document in cursor
    }


@strawberry.type
class Collection:
    id: str
    name: str


@strawberry.type
class RecipeNutrition:
    calories_kcal: float | None
    protein_g: float | None
    carbohydrates_g: float | None
    fiber_g: float | None
    fat_g: float | None
    sodium_mg: float | None
    source: str


@strawberry.type
class RecipeIngredient:
    name: str
    amount: float | None
    unit: str | None


@strawberry.input
class RecipeNutritionInput:
    calories_kcal: float | None = None
    protein_g: float | None = None
    carbohydrates_g: float | None = None
    fiber_g: float | None = None
    fat_g: float | None = None
    sodium_mg: float | None = None
    source: str | None = None


@strawberry.input
class RecipeIngredientInput:
    name: str
    amount: float | None = None
    unit: str | None = None


def recipe_nutrition_input_data(
    nutrition: RecipeNutritionInput | None,
) -> dict[str, Any] | None:
    if nutrition is None:
        return None
    return {
        "calories_kcal": nutrition.calories_kcal,
        "protein_g": nutrition.protein_g,
        "carbohydrates_g": nutrition.carbohydrates_g,
        "fiber_g": nutrition.fiber_g,
        "fat_g": nutrition.fat_g,
        "sodium_mg": nutrition.sodium_mg,
        "source": nutrition.source,
    }


def nutrition_to_document(
    nutrition: RecipeNutritionData | None,
) -> dict[str, Any] | None:
    if nutrition is None:
        return None
    values = nutrition.model_dump(exclude_none=True)
    if not values:
        return None
    return {
        **values,
        "source": nutrition.source or "creator_entered",
    }


def to_recipe_nutrition(value: Any) -> RecipeNutrition | None:
    if not isinstance(value, dict):
        return None

    nutrition_values = {
        "calories_kcal": value.get("calories_kcal"),
        "protein_g": value.get("protein_g"),
        "carbohydrates_g": value.get("carbohydrates_g"),
        "fiber_g": value.get("fiber_g"),
        "fat_g": value.get("fat_g"),
        "sodium_mg": value.get("sodium_mg"),
    }
    if not any(nutrient is not None for nutrient in nutrition_values.values()):
        return None
    return RecipeNutrition(
        **nutrition_values,
        source=value.get("source") or "creator_entered",
    )


def to_recipe_ingredient_details(document: dict[str, Any]) -> list[RecipeIngredient]:
    ingredient_details = document.get("ingredient_details")
    if isinstance(ingredient_details, list):
        return [
            RecipeIngredient(
                name=ingredient["name"],
                amount=ingredient.get("amount"),
                unit=ingredient.get("unit"),
            )
            for ingredient in ingredient_details
            if isinstance(ingredient, dict)
            and isinstance(ingredient.get("name"), str)
        ]

    return [
        RecipeIngredient(name=ingredient, amount=None, unit=None)
        for ingredient in document.get("ingredients") or []
        if isinstance(ingredient, str)
    ]


@strawberry.type
class MyRecipe:
    id: str
    title: str
    description: str
    ingredients: list[str]
    ingredient_details: list[RecipeIngredient]
    steps: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    image_url: str | None
    photo_content_type: str | None
    photo_base64: str | None
    is_private: bool
    collection_id: str | None
    nutrition: RecipeNutrition | None


@strawberry.type
class PublicRecipe:
    id: str
    title: str
    description: str
    ingredients: list[str]
    steps: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    image_url: str | None
    photo_content_type: str | None
    photo_base64: str | None
    is_mine: bool
    is_followed: bool
    is_liked: bool
    likes_count: int
    nutrition: RecipeNutrition | None


@strawberry.type
class RecipeCreator:
    id: str
    first_name: str | None
    last_name: str | None
    profile_image: str | None


@strawberry.type
class UserProfile:
    id: str
    first_name: str | None
    last_name: str | None
    profile_image: str | None
    is_mine: bool
    is_following: bool
    followers_count: int
    recipes: list[PublicRecipe]

    @strawberry.field
    async def following(self) -> list[SocialUser]:
        database = get_database()
        relations = database["user_follows"].find(
            {"follower_id": self.id}
        ).sort("created_at", -1)
        followed_ids = [
            relation["followed_id"] async for relation in relations
        ]
        return await get_social_users(database, followed_ids)

    @strawberry.field
    async def followers(self) -> list[SocialUser]:
        database = get_database()
        relations = database["user_follows"].find(
            {"followed_id": self.id}
        ).sort("created_at", -1)
        follower_ids = [
            relation["follower_id"] async for relation in relations
        ]
        return await get_social_users(database, follower_ids)


def to_public_recipe(
    document: dict[str, Any],
    owner_id: str | None,
    followed_owner_ids: set[str] | None = None,
    liked_recipe_ids: set[str] | None = None,
    like_counts: dict[str, int] | None = None,
) -> PublicRecipe:
    photo = document.get("photo")
    return PublicRecipe(
        id=str(document["_id"]),
        title=document["title"],
        description=document["description"],
        ingredients=document["ingredients"],
        steps=document["steps"],
        prep_time_minutes=document["prep_time_minutes"],
        servings=document["servings"],
        meal_type=document["meal_type"],
        dietary_preferences=document.get("dietary_preferences") or [],
        cuisine=document.get("cuisine"),
        difficulty=document.get("difficulty"),
        image_url=document.get("image_url"),
        photo_content_type=photo["content_type"] if photo else None,
        photo_base64=b64encode(photo["data"]).decode("ascii") if photo else None,
        is_mine=owner_id is not None and document.get("owner_id") == owner_id,
        is_followed=(
            owner_id is not None
            and followed_owner_ids is not None
            and document.get("owner_id") in followed_owner_ids
        ),
        is_liked=liked_recipe_ids is not None
        and str(document["_id"]) in liked_recipe_ids,
        likes_count=(like_counts or {}).get(str(document["_id"]), 0),
        nutrition=to_recipe_nutrition(document.get("nutrition")),
    )


async def get_liked_recipe_ids(
    database: Any,
    owner_id: str | None,
    documents: list[dict[str, Any]],
) -> set[str]:
    if owner_id is None or not documents:
        return set()

    recipe_ids = [str(document["_id"]) for document in documents]
    cursor = database["recipe_likes"].find(
        {"owner_id": owner_id, "recipe_id": {"$in": recipe_ids}}
    )
    return {relation["recipe_id"] async for relation in cursor}


async def get_recipe_like_counts(
    database: Any,
    documents: list[dict[str, Any]],
) -> dict[str, int]:
    if not documents:
        return {}

    recipe_ids = [str(document["_id"]) for document in documents]
    cursor = database["recipe_likes"].aggregate(
        [
            {"$match": {"recipe_id": {"$in": recipe_ids}}},
            {
                "$group": {
                    "_id": "$recipe_id",
                    "likes_count": {"$sum": 1},
                }
            },
        ]
    )
    return {
        result["_id"]: result["likes_count"]
        async for result in cursor
    }


@strawberry.type
class RecipeDetails:
    id: str
    title: str
    description: str
    ingredients: list[str]
    steps: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    image_url: str | None
    source_url: str | None
    photo_content_type: str | None
    photo_base64: str | None
    is_private: bool
    is_mine: bool
    is_liked: bool
    likes_count: int
    creator: RecipeCreator | None
    nutrition: RecipeNutrition | None


@strawberry.type
class SavedPublicRecipe:
    id: str
    title: str
    description: str
    ingredients: list[str]
    steps: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    image_url: str | None
    photo_content_type: str | None
    photo_base64: str | None
    collection_id: str | None
    collection_name: str | None


@strawberry.type
class SavedRecipeSummary:
    recipe_id: str
    collection_name: str | None


@strawberry.type
class RecipeMetadata:
    dietary_preferences: list[str]
    custom_dietary_preferences: list[str]
    cuisines: list[str]
    custom_cuisines: list[str]
    difficulties: list[str]


@strawberry.type
class Query:
    @strawberry.field
    async def estimate_recipe_nutrition(
        self,
        info: strawberry.Info,
        ingredients: list[RecipeIngredientInput],
        servings: int,
    ) -> RecipeNutrition:
        require_owner_id(info)
        if not 1 <= len(ingredients) <= 30 or servings <= 0:
            raise GraphQLError("Provide valid ingredient and serving amounts.")
        values = await estimate_recipe_nutrition(
            [
                {
                    "name": ingredient.name,
                    "amount": ingredient.amount,
                    "unit": ingredient.unit,
                }
                for ingredient in ingredients
            ],
            servings,
        )
        return RecipeNutrition(**values)

    @strawberry.field
    async def recipe_metadata(self, info: strawberry.Info) -> RecipeMetadata:
        custom_preferences: list[str] = []
        custom_cuisines: list[str] = []
        user = getattr(info.context, "user", None)
        if user:
            owner_id = user.get("sub")
            if not isinstance(owner_id, str) or not owner_id:
                raise GraphQLError("401: Unauthorized")
            cursor = get_database()["dietary_preferences"].find(
                {"owner_id": owner_id}
            ).sort("normalized_name", 1)
            custom_preferences = [
                document["preference"] async for document in cursor
            ]
            cuisine_cursor = get_database()["cuisines"].find(
                {"owner_id": owner_id}
            ).sort("normalized_name", 1)
            custom_cuisines = [
                document["cuisine"] async for document in cuisine_cursor
            ]

        return RecipeMetadata(
            dietary_preferences=list(RECIPE_DIETARY_PREFERENCES),
            custom_dietary_preferences=custom_preferences,
            cuisines=list(RECIPE_CUISINES),
            custom_cuisines=custom_cuisines,
            difficulties=list(RECIPE_DIFFICULTIES),
        )

    @strawberry.field
    async def my_collections(self, info: strawberry.Info) -> list[Collection]:
        owner_id = require_owner_id(info)
        cursor = get_database()["collections"].find(
            {"owner_id": owner_id}
        ).sort("name", 1)
        return [
            Collection(id=str(document["_id"]), name=document["name"])
            async for document in cursor
        ]

    @strawberry.field
    async def my_recipes(self, info: strawberry.Info) -> list[MyRecipe]:
        owner_id = require_owner_id(info)
        cursor = get_database()["recipes"].find(
            {"owner_id": owner_id}
        ).sort("created_at", -1)
        recipes = []
        async for document in cursor:
            photo = document["photo"]
            recipes.append(
                MyRecipe(
                    id=str(document["_id"]),
                    title=document["title"],
                    description=document["description"],
                    ingredients=document.get("ingredients") or [],
                    ingredient_details=to_recipe_ingredient_details(document),
                    steps=document.get("steps") or [],
                    prep_time_minutes=document["prep_time_minutes"],
                    servings=document["servings"],
                    meal_type=document.get("meal_type", "lunch"),
                    dietary_preferences=document.get("dietary_preferences") or [],
                    cuisine=document.get("cuisine"),
                    difficulty=document.get("difficulty"),
                    image_url=document.get("image_url"),
                    photo_content_type=photo["content_type"] if photo else None,
                    photo_base64=(
                        b64encode(photo["data"]).decode("ascii") if photo else None
                    ),
                    is_private=document.get("is_private", True),
                    collection_id=(
                        str(document["collection_id"])
                        if document.get("collection_id") is not None
                        else None
                    ),
                    nutrition=to_recipe_nutrition(document.get("nutrition")),
                )
            )
        return recipes

    @strawberry.field
    async def public_recipes(self, info: strawberry.Info) -> list[PublicRecipe]:
        user = getattr(info.context, "user", None)
        owner_id = user.get("sub") if isinstance(user, dict) else None
        if not isinstance(owner_id, str) or not owner_id:
            owner_id = None
        database = get_database()
        followed_owner_ids = (
            {
                relation["followed_id"]
                async for relation in database["user_follows"].find(
                    {"follower_id": owner_id}
                )
            }
            if owner_id is not None
            else set()
        )
        cursor = database["recipes"].find(
            {"is_private": False}
        ).sort("created_at", -1)
        recipes = [document async for document in cursor]
        recipes.sort(
            key=lambda document: document.get("owner_id") not in followed_owner_ids
        )
        liked_recipe_ids = await get_liked_recipe_ids(database, owner_id, recipes)
        like_counts = await get_recipe_like_counts(database, recipes)
        return [
            to_public_recipe(
                document,
                owner_id,
                followed_owner_ids,
                liked_recipe_ids,
                like_counts,
            )
            for document in recipes
        ]

    @strawberry.field
    async def user_profile(
        self, info: strawberry.Info, user_id: str
    ) -> UserProfile | None:
        viewer_id = require_owner_id(info)
        if not ObjectId.is_valid(user_id):
            return None

        database = get_database()
        user = await database["users"].find_one(
            {"_id": ObjectId(user_id)},
            {"first_name": 1, "last_name": 1, "profile_image": 1},
        )
        if user is None:
            return None
        canonical_id = str(user["_id"])
        follows = database["user_follows"]
        is_following = canonical_id != viewer_id and (
            await follows.find_one(
                {"follower_id": viewer_id, "followed_id": canonical_id}
            )
            is not None
        )
        followers_count = await follows.count_documents(
            {"followed_id": canonical_id}
        )
        cursor = database["recipes"].find(
            {"owner_id": canonical_id, "is_private": False}
        ).sort("created_at", -1)
        recipe_documents = [document async for document in cursor]
        liked_recipe_ids = await get_liked_recipe_ids(
            database, viewer_id, recipe_documents
        )
        like_counts = await get_recipe_like_counts(database, recipe_documents)
        return UserProfile(
            id=canonical_id,
            first_name=user.get("first_name"),
            last_name=user.get("last_name"),
            profile_image=user.get("profile_image"),
            is_mine=canonical_id == viewer_id,
            is_following=is_following,
            followers_count=followers_count,
            recipes=[
                to_public_recipe(
                    document,
                    viewer_id,
                    {canonical_id} if is_following else set(),
                    liked_recipe_ids,
                    like_counts,
                )
                for document in recipe_documents
            ],
        )

    @strawberry.field
    async def recipe_details(
        self, info: strawberry.Info, recipe_id: str
    ) -> RecipeDetails | None:
        if not ObjectId.is_valid(recipe_id):
            return None

        user = getattr(info.context, "user", None)
        owner_id = user.get("sub") if isinstance(user, dict) else None
        query: dict[str, Any] = {"_id": ObjectId(recipe_id)}
        if isinstance(owner_id, str) and owner_id:
            query["$or"] = [
                {"owner_id": owner_id},
                {"is_private": False},
            ]
        else:
            owner_id = None
            query["is_private"] = False

        database = get_database()
        document = await database["recipes"].find_one(query)
        if document is None:
            return None

        creator_id = document.get("owner_id")
        is_liked = (
            owner_id is not None
            and owner_id != creator_id
            and not document.get("is_private", True)
            and await database["recipe_likes"].find_one(
                {"owner_id": owner_id, "recipe_id": str(document["_id"])}
            )
            is not None
        )
        likes_count = await database["recipe_likes"].count_documents(
            {"recipe_id": str(document["_id"])}
        )
        creator_document = (
            await database["users"].find_one(
                {"_id": ObjectId(creator_id)},
                {"first_name": 1, "last_name": 1, "profile_image": 1},
            )
            if isinstance(creator_id, str) and ObjectId.is_valid(creator_id)
            else None
        )
        photo = document.get("photo")
        source_url = document.get("source_url")
        if "source_url" not in document:
            image_url = document.get("image_url")
            match = (
                re.fullmatch(
                    r"https://img\.youtube\.com/vi/([A-Za-z0-9_-]{11})/hqdefault\.jpg",
                    image_url,
                )
                if isinstance(image_url, str)
                else None
            )
            if match:
                source_url = f"https://www.youtube.com/watch?v={match.group(1)}"
        return RecipeDetails(
            id=str(document["_id"]),
            title=document["title"],
            description=document.get("description") or "",
            ingredients=document.get("ingredients") or [],
            steps=document.get("steps") or [],
            prep_time_minutes=document["prep_time_minutes"],
            servings=document["servings"],
            meal_type=document.get("meal_type", "lunch"),
            dietary_preferences=document.get("dietary_preferences") or [],
            cuisine=document.get("cuisine"),
            difficulty=document.get("difficulty"),
            image_url=document.get("image_url"),
            source_url=source_url,
            photo_content_type=photo["content_type"] if photo else None,
            photo_base64=(
                b64encode(photo["data"]).decode("ascii") if photo else None
            ),
            is_private=document.get("is_private", True),
            is_mine=owner_id is not None and document.get("owner_id") == owner_id,
            is_liked=is_liked,
            likes_count=likes_count,
            creator=(
                RecipeCreator(
                    id=str(creator_document["_id"]),
                    first_name=creator_document.get("first_name"),
                    last_name=creator_document.get("last_name"),
                    profile_image=creator_document.get("profile_image"),
                )
                if creator_document is not None
                else None
            ),
            nutrition=to_recipe_nutrition(document.get("nutrition")),
        )

    @strawberry.field
    async def my_saved_recipes(
        self, info: strawberry.Info
    ) -> list[SavedPublicRecipe]:
        owner_id = require_owner_id(info)
        database = get_database()
        collection_names = await get_collection_names(database, owner_id)
        cursor = database["saved_recipes"].find(
            {"owner_id": owner_id}
        ).sort("saved_at", -1)
        saved_recipes = []
        async for saved_document in cursor:
            recipe_document = await database["recipes"].find_one(
                {
                    "_id": saved_document["recipe_id"],
                    "is_private": False,
                }
            )
            if recipe_document is None:
                continue

            photo = recipe_document.get("photo")
            collection_id = saved_document.get("collection_id")
            saved_recipes.append(
                SavedPublicRecipe(
                    id=str(recipe_document["_id"]),
                    title=recipe_document["title"],
                    description=recipe_document["description"],
                    ingredients=recipe_document["ingredients"],
                    steps=recipe_document["steps"],
                    prep_time_minutes=recipe_document["prep_time_minutes"],
                    servings=recipe_document["servings"],
                    meal_type=recipe_document["meal_type"],
                    dietary_preferences=(
                        recipe_document.get("dietary_preferences") or []
                    ),
                    cuisine=recipe_document.get("cuisine"),
                    difficulty=recipe_document.get("difficulty"),
                    image_url=recipe_document.get("image_url"),
                    photo_content_type=(
                        photo["content_type"] if photo else None
                    ),
                    photo_base64=(
                        b64encode(photo["data"]).decode("ascii") if photo else None
                    ),
                    collection_id=(
                        str(collection_id) if collection_id is not None else None
                    ),
                    collection_name=(
                        collection_names.get(str(collection_id))
                        if collection_id is not None
                        else None
                    ),
                )
            )
        return saved_recipes

    @strawberry.field
    async def my_saved_recipes_summary(
        self, info: strawberry.Info
    ) -> list[SavedRecipeSummary]:
        owner_id = require_owner_id(info)
        database = get_database()
        collection_names = await get_collection_names(database, owner_id)
        cursor = database["saved_recipes"].find(
            {"owner_id": owner_id}
        ).sort("saved_at", -1)
        return [
            SavedRecipeSummary(
                recipe_id=str(saved_document["recipe_id"]),
                collection_name=(
                    collection_names.get(str(collection_id))
                    if (collection_id := saved_document.get("collection_id"))
                    is not None
                    else None
                ),
            )
            async for saved_document in cursor
        ]


@strawberry.input
class CreateRecipeInput:
    title: str
    ingredients: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    ingredient_details: list[RecipeIngredientInput] | None = None
    description: str | None = None
    steps: list[str] = strawberry.field(default_factory=list)
    dietary_preferences: list[str] = strawberry.field(default_factory=list)
    cuisine: str | None = None
    difficulty: str | None = None
    image_url: str | None = None
    source_url: str | None = None
    photo_base64: str | None = None
    photo_content_type: str | None = None
    collection_id: str | None = None
    publish: bool = False
    nutrition: RecipeNutritionInput | None = None


@strawberry.input
class UpdateRecipeInput:
    title: str
    ingredients: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    ingredient_details: list[RecipeIngredientInput] | None = None
    description: str | None = None
    steps: list[str] = strawberry.field(default_factory=list)
    dietary_preferences: list[str] = strawberry.field(default_factory=list)
    cuisine: str | None = None
    difficulty: str | None = None
    image_url: str | None = None
    photo_base64: str | None = None
    photo_content_type: str | None = None
    collection_id: str | None = None
    nutrition: RecipeNutritionInput | None = None


@strawberry.type
class Recipe:
    id: str
    title: str
    description: str
    ingredients: list[str]
    steps: list[str]
    prep_time_minutes: int
    servings: int
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    image_url: str | None
    photo_content_type: str | None
    collection_id: str | None
    is_private: bool
    created_at: datetime
    nutrition: RecipeNutrition | None


@strawberry.type
class Mutation:
    @strawberry.mutation
    async def add_cuisine(self, info: strawberry.Info, cuisine: str) -> str:
        owner_id = require_owner_id(info)

        try:
            cuisine_data = CuisineCreateData.model_validate({"cuisine": cuisine})
        except ValidationError as error:
            raise GraphQLError(
                "Cuisine must contain 1 to 60 characters",
                extensions={"code": "BAD_USER_INPUT"},
            ) from error

        standard_cuisine = next(
            (
                option
                for option in RECIPE_CUISINES
                if option.casefold() == cuisine_data.normalized_name
            ),
            None,
        )
        if standard_cuisine is not None:
            return standard_cuisine

        cuisines = get_database()["cuisines"]
        await cuisines.update_one(
            {
                "owner_id": owner_id,
                "normalized_name": cuisine_data.normalized_name,
            },
            {
                "$setOnInsert": {
                    "owner_id": owner_id,
                    "cuisine": cuisine_data.cuisine,
                    "normalized_name": cuisine_data.normalized_name,
                }
            },
            upsert=True,
        )
        saved = await cuisines.find_one(
            {
                "owner_id": owner_id,
                "normalized_name": cuisine_data.normalized_name,
            }
        )
        if saved is None:
            raise GraphQLError("Could not save cuisine")
        return saved["cuisine"]

    @strawberry.mutation
    async def add_dietary_preference(
        self, info: strawberry.Info, preference: str
    ) -> str:
        owner_id = require_owner_id(info)

        try:
            preference_data = DietaryPreferenceCreateData.model_validate(
                {"preference": preference}
            )
        except ValidationError as error:
            raise GraphQLError(
                "Dietary preference must contain 1 to 60 characters",
                extensions={"code": "BAD_USER_INPUT"},
            ) from error

        preferences = get_database()["dietary_preferences"]
        await preferences.update_one(
            {
                "owner_id": owner_id,
                "normalized_name": preference_data.normalized_name,
            },
            {
                "$setOnInsert": {
                    "owner_id": owner_id,
                    "preference": preference_data.preference,
                    "normalized_name": preference_data.normalized_name,
                }
            },
            upsert=True,
        )
        saved = await preferences.find_one(
            {
                "owner_id": owner_id,
                "normalized_name": preference_data.normalized_name,
            }
        )
        if saved is None:
            raise GraphQLError("Could not save dietary preference")
        return saved["preference"]

    @strawberry.mutation
    async def create_collection(
        self, info: strawberry.Info, name: str
    ) -> Collection:
        owner_id = require_owner_id(info)

        try:
            collection_data = CollectionCreateData.model_validate({"name": name})
        except ValidationError as error:
            raise GraphQLError(
                "Collection name must contain 1 to 80 characters",
                extensions={"code": "BAD_USER_INPUT"},
            ) from error

        collection_document = {
            "owner_id": owner_id,
            "name": collection_data.name,
            "normalized_name": collection_data.normalized_name,
            "created_at": datetime.now(timezone.utc),
        }
        try:
            result = await get_database()["collections"].insert_one(
                collection_document
            )
        except DuplicateKeyError as error:
            raise GraphQLError(
                "A collection with this name already exists",
                extensions={"code": "COLLECTION_EXISTS"},
            ) from error

        return Collection(id=str(result.inserted_id), name=collection_data.name)

    @strawberry.mutation
    async def save_public_recipe(
        self,
        info: strawberry.Info,
        recipe_id: str,
        collection_id: str | None = None,
    ) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        recipe_object_id = ObjectId(recipe_id)
        database = get_database()
        recipe = await database["recipes"].find_one(
            {"_id": recipe_object_id, "is_private": False}
        )
        if recipe is None:
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        collection_object_id = None
        if collection_id is not None:
            if not ObjectId.is_valid(collection_id):
                raise GraphQLError(
                    "Invalid collection",
                    extensions={"code": "BAD_USER_INPUT"},
                )
            collection_object_id = ObjectId(collection_id)
            collection = await database["collections"].find_one(
                {"_id": collection_object_id, "owner_id": owner_id}
            )
            if collection is None:
                raise GraphQLError(
                    "Collection not found",
                    extensions={"code": "BAD_USER_INPUT"},
                )

        await database["saved_recipes"].update_one(
            {"owner_id": owner_id, "recipe_id": recipe_object_id},
            {
                "$set": {
                    "collection_id": collection_object_id,
                    "saved_at": datetime.now(timezone.utc),
                },
                "$setOnInsert": {
                    "owner_id": owner_id,
                    "recipe_id": recipe_object_id,
                },
            },
            upsert=True,
        )
        return True

    @strawberry.mutation
    async def remove_saved_recipe(
        self, info: strawberry.Info, recipe_id: str
    ) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        result = await get_database()["saved_recipes"].delete_one(
            {"owner_id": owner_id, "recipe_id": ObjectId(recipe_id)}
        )
        return result.deleted_count > 0

    @strawberry.mutation
    async def create_recipe(
        self, info: strawberry.Info, input: CreateRecipeInput
    ) -> Recipe:
        owner_id = require_owner_id(info)

        try:
            recipe_data = RecipeCreateData.model_validate(
                {
                    "title": input.title,
                    "description": input.description or "",
                    "ingredients": input.ingredients,
                    "ingredient_details": (
                        [
                            {
                                "name": ingredient.name,
                                "amount": ingredient.amount,
                                "unit": ingredient.unit,
                            }
                            for ingredient in input.ingredient_details
                        ]
                        if input.ingredient_details is not None
                        else None
                    ),
                    "steps": input.steps,
                    "prep_time_minutes": input.prep_time_minutes,
                    "servings": input.servings,
                    "meal_type": input.meal_type,
                    "dietary_preferences": input.dietary_preferences,
                    "cuisine": input.cuisine,
                    "difficulty": input.difficulty,
                    "image_url": input.image_url,
                    "source_url": input.source_url,
                    "photo_base64": input.photo_base64,
                    "photo_content_type": input.photo_content_type,
                    "nutrition": recipe_nutrition_input_data(input.nutrition),
                }
            )
            photo_bytes = recipe_data.decoded_photo()
        except (ValidationError, ValueError) as error:
            raise GraphQLError(
                "Invalid recipe input",
                extensions={"code": "BAD_USER_INPUT"},
            ) from error

        collection_object_id = None
        if input.collection_id is not None:
            if not ObjectId.is_valid(input.collection_id):
                raise GraphQLError(
                    "Invalid collection",
                    extensions={"code": "BAD_USER_INPUT"},
                )
            collection_object_id = ObjectId(input.collection_id)
            collection = await get_database()["collections"].find_one(
                {"_id": collection_object_id, "owner_id": owner_id}
            )
            if collection is None:
                raise GraphQLError(
                    "Collection not found",
                    extensions={"code": "BAD_USER_INPUT"},
                )

        created_at = datetime.now(timezone.utc)
        recipe_document: dict[str, Any] = {
            "owner_id": owner_id,
            "title": recipe_data.title,
            "description": recipe_data.description,
            "ingredients": recipe_data.ingredients,
            "steps": recipe_data.steps,
            "prep_time_minutes": recipe_data.prep_time_minutes,
            "servings": recipe_data.servings,
            "meal_type": recipe_data.meal_type,
            "dietary_preferences": recipe_data.dietary_preferences,
            "cuisine": recipe_data.cuisine,
            "difficulty": recipe_data.difficulty,
            "image_url": recipe_data.image_url,
            "source_url": recipe_data.source_url,
            "photo": (
                {
                    "content_type": recipe_data.photo_content_type,
                    "data": Binary(photo_bytes),
                }
                if photo_bytes is not None
                else None
            ),
            "nutrition": nutrition_to_document(recipe_data.nutrition),
            "collection_id": collection_object_id,
            "is_private": not input.publish,
            "created_at": created_at,
        }
        if recipe_data.ingredient_details is not None:
            recipe_document["ingredient_details"] = [
                ingredient.model_dump()
                for ingredient in recipe_data.ingredient_details
            ]

        result = await get_database()["recipes"].insert_one(recipe_document)
        return Recipe(
            id=str(result.inserted_id),
            title=recipe_data.title,
            description=recipe_data.description,
            ingredients=recipe_data.ingredients,
            steps=recipe_data.steps,
            prep_time_minutes=recipe_data.prep_time_minutes,
            servings=recipe_data.servings,
            meal_type=recipe_data.meal_type,
            dietary_preferences=recipe_data.dietary_preferences,
            cuisine=recipe_data.cuisine,
            difficulty=recipe_data.difficulty,
            image_url=recipe_data.image_url,
            photo_content_type=recipe_data.photo_content_type,
            collection_id=(
                str(collection_object_id) if collection_object_id is not None else None
            ),
            is_private=not input.publish,
            created_at=created_at,
            nutrition=to_recipe_nutrition(
                recipe_document.get("nutrition")
            ),
        )

    @strawberry.mutation
    async def publish_recipe(self, info: strawberry.Info, recipe_id: str) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        result = await get_database()["recipes"].update_one(
            {"_id": ObjectId(recipe_id), "owner_id": owner_id},
            {"$set": {"is_private": False}},
        )
        if result.matched_count == 0:
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})
        return True

    @strawberry.mutation
    async def update_recipe(
        self,
        info: strawberry.Info,
        recipe_id: str,
        input: UpdateRecipeInput,
    ) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        try:
            recipe_data = RecipeCreateData.model_validate(
                {
                    "title": input.title,
                    "description": input.description or "",
                    "ingredients": input.ingredients,
                    "ingredient_details": (
                        [
                            {
                                "name": ingredient.name,
                                "amount": ingredient.amount,
                                "unit": ingredient.unit,
                            }
                            for ingredient in input.ingredient_details
                        ]
                        if input.ingredient_details is not None
                        else None
                    ),
                    "steps": input.steps,
                    "prep_time_minutes": input.prep_time_minutes,
                    "servings": input.servings,
                    "meal_type": input.meal_type,
                    "dietary_preferences": input.dietary_preferences,
                    "cuisine": input.cuisine,
                    "difficulty": input.difficulty,
                    "image_url": input.image_url,
                    "photo_base64": input.photo_base64,
                    "photo_content_type": input.photo_content_type,
                    "nutrition": recipe_nutrition_input_data(input.nutrition),
                }
            )
            photo_bytes = recipe_data.decoded_photo()
        except (ValidationError, ValueError) as error:
            raise GraphQLError(
                "Invalid recipe input",
                extensions={"code": "BAD_USER_INPUT"},
            ) from error

        collection_object_id = None
        if input.collection_id is not None:
            if not ObjectId.is_valid(input.collection_id):
                raise GraphQLError(
                    "Invalid collection",
                    extensions={"code": "BAD_USER_INPUT"},
                )
            collection_object_id = ObjectId(input.collection_id)
            collection = await get_database()["collections"].find_one(
                {"_id": collection_object_id, "owner_id": owner_id}
            )
            if collection is None:
                raise GraphQLError(
                    "Collection not found",
                    extensions={"code": "BAD_USER_INPUT"},
                )

        update_fields: dict[str, Any] = {
            "title": recipe_data.title,
            "description": recipe_data.description,
            "ingredients": recipe_data.ingredients,
            "steps": recipe_data.steps,
            "prep_time_minutes": recipe_data.prep_time_minutes,
            "servings": recipe_data.servings,
            "meal_type": recipe_data.meal_type,
            "dietary_preferences": recipe_data.dietary_preferences,
            "cuisine": recipe_data.cuisine,
            "difficulty": recipe_data.difficulty,
            "collection_id": collection_object_id,
        }
        if recipe_data.ingredient_details is not None:
            update_fields["ingredient_details"] = [
                ingredient.model_dump()
                for ingredient in recipe_data.ingredient_details
            ]
        if input.nutrition is not None:
            update_fields["nutrition"] = nutrition_to_document(
                recipe_data.nutrition
            )
        if recipe_data.image_url is not None:
            update_fields["image_url"] = recipe_data.image_url
        if photo_bytes is not None:
            update_fields["photo"] = {
                "content_type": recipe_data.photo_content_type,
                "data": Binary(photo_bytes),
            }

        result = await get_database()["recipes"].update_one(
            {"_id": ObjectId(recipe_id), "owner_id": owner_id},
            {"$set": update_fields},
        )
        if result.matched_count == 0:
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})
        return True

    @strawberry.mutation
    async def delete_recipe(self, info: strawberry.Info, recipe_id: str) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        recipe_object_id = ObjectId(recipe_id)
        result = await get_database()["recipes"].delete_one(
            {"_id": recipe_object_id, "owner_id": owner_id}
        )
        if result.deleted_count == 0:
            raise GraphQLError("Recipe not found", extensions={"code": "NOT_FOUND"})

        await get_database()["saved_recipes"].delete_many(
            {"recipe_id": recipe_object_id}
        )
        await get_database()["meal_plan_entries"].delete_many(
            {"recipe_id": recipe_object_id}
        )
        return True
