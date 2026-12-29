from datetime import datetime, timezone
from typing import Any

import strawberry
from bson import ObjectId
from graphql import GraphQLError
from pymongo.errors import DuplicateKeyError

from app.db.database import get_database
from app.recipes.schema import require_owner_id
from app.graphql.social_types import SocialUser, get_social_users


def canonical_user_id(user_id: str) -> str:
    if not ObjectId.is_valid(user_id):
        raise GraphQLError("400: Invalid user id")
    return str(ObjectId(user_id))


@strawberry.type
class SocialMutation:
    @strawberry.mutation
    async def set_recipe_like(
        self, info: strawberry.Info, recipe_id: str, liked: bool
    ) -> bool:
        owner_id = require_owner_id(info)
        if not ObjectId.is_valid(recipe_id):
            raise GraphQLError("400: Invalid recipe id")
        canonical_recipe_id = str(ObjectId(recipe_id))
        database = get_database()
        likes = database["recipe_likes"]

        if not liked:
            await likes.delete_one(
                {"owner_id": owner_id, "recipe_id": canonical_recipe_id}
            )
            return False

        recipe = await database["recipes"].find_one(
            {"_id": ObjectId(canonical_recipe_id), "is_private": False},
            {"owner_id": 1},
        )
        if recipe is None:
            raise GraphQLError("404: Recipe not found")
        if recipe.get("owner_id") == owner_id:
            raise GraphQLError("400: Cannot like your own recipe")

        relation = {"owner_id": owner_id, "recipe_id": canonical_recipe_id}
        try:
            await likes.update_one(
                relation,
                {
                    "$setOnInsert": {
                        **relation,
                        "created_at": datetime.now(timezone.utc),
                    }
                },
                upsert=True,
            )
        except DuplicateKeyError:
            if await likes.find_one(relation) is None:
                raise
        return True

    @strawberry.mutation
    async def follow_user(self, info: strawberry.Info, user_id: str) -> bool:
        follower_id = require_owner_id(info)
        followed_id = canonical_user_id(user_id)
        if follower_id == followed_id:
            raise GraphQLError("400: Cannot follow yourself")

        database = get_database()
        user = await database["users"].find_one({"_id": ObjectId(followed_id)})
        if user is None:
            raise GraphQLError("404: User not found")

        follows = database["user_follows"]
        relation = {"follower_id": follower_id, "followed_id": followed_id}
        try:
            await follows.update_one(
                relation,
                {
                    "$setOnInsert": {
                        **relation,
                        "created_at": datetime.now(timezone.utc),
                    }
                },
                upsert=True,
            )
        except DuplicateKeyError:
            if await follows.find_one(relation) is None:
                raise
        return True

    @strawberry.mutation
    async def unfollow_user(self, info: strawberry.Info, user_id: str) -> bool:
        follower_id = require_owner_id(info)
        followed_id = canonical_user_id(user_id)
        await get_database()["user_follows"].delete_one(
            {"follower_id": follower_id, "followed_id": followed_id}
        )
        return True


@strawberry.type
class SocialQuery:
    @strawberry.field
    async def my_following(self, info: strawberry.Info) -> list[SocialUser]:
        owner_id = require_owner_id(info)
        database = get_database()
        relations = database["user_follows"].find(
            {"follower_id": owner_id}
        ).sort("created_at", -1)
        followed_ids = [
            relation["followed_id"] async for relation in relations
        ]
        return await get_social_users(database, followed_ids)

    @strawberry.field
    async def my_followers(self, info: strawberry.Info) -> list[SocialUser]:
        owner_id = require_owner_id(info)
        database = get_database()
        relations = database["user_follows"].find(
            {"followed_id": owner_id}
        ).sort("created_at", -1)
        follower_ids = [
            relation["follower_id"] async for relation in relations
        ]
        return await get_social_users(database, follower_ids)
