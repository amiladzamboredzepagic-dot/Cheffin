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
