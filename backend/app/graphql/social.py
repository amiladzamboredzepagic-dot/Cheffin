from datetime import datetime, timezone
from typing import Any

import strawberry
from bson import ObjectId
from graphql import GraphQLError
from pymongo.errors import DuplicateKeyError

from app.db.database import get_database
from app.recipes.schema import require_owner_id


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
class FollowedUser:
    id: str
    first_name: str | None
    last_name: str | None
    profile_image: str | None


@strawberry.type
class SocialQuery:
    @strawberry.field
    async def my_following(self, info: strawberry.Info) -> list[FollowedUser]:
        owner_id = require_owner_id(info)
        database = get_database()
        relations = database["user_follows"].find(
            {"follower_id": owner_id}
        ).sort("created_at", -1)
        followed_ids = [
            relation["followed_id"] async for relation in relations
        ]
        if not followed_ids:
            return []

        valid_ids = [ObjectId(user_id) for user_id in followed_ids if ObjectId.is_valid(user_id)]
        users = database["users"].find(
            {"_id": {"$in": valid_ids}},
            {"first_name": 1, "last_name": 1, "profile_image": 1},
        )
        users_by_id = {str(user["_id"]): user async for user in users}
        return [
            FollowedUser(
                id=user_id,
                first_name=users_by_id[user_id].get("first_name"),
                last_name=users_by_id[user_id].get("last_name"),
                profile_image=users_by_id[user_id].get("profile_image"),
            )
            for user_id in followed_ids
            if user_id in users_by_id
        ]
