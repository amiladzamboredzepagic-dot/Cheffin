from typing import Any

import strawberry
from bson import ObjectId


@strawberry.type
class SocialUser:
    id: str
    first_name: str | None
    last_name: str | None
    profile_image: str | None


async def get_social_users(
    database: Any, user_ids: list[str]
) -> list[SocialUser]:
    valid_ids = [
        ObjectId(user_id) for user_id in user_ids if ObjectId.is_valid(user_id)
    ]
    if not valid_ids:
        return []

    users = database["users"].find(
        {"_id": {"$in": valid_ids}},
        {"first_name": 1, "last_name": 1, "profile_image": 1},
    )
    users_by_id = {str(user["_id"]): user async for user in users}
    return [
        SocialUser(
            id=user_id,
            first_name=users_by_id[user_id].get("first_name"),
            last_name=users_by_id[user_id].get("last_name"),
            profile_image=users_by_id[user_id].get("profile_image"),
        )
        for user_id in user_ids
        if user_id in users_by_id
    ]
