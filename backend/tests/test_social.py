import unittest
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId

from app.graphql.schema import schema


class FakeUsersCollection:
    def __init__(self, user_ids: list[ObjectId]) -> None:
        self.users = [{"_id": user_id} for user_id in user_ids]

    async def find_one(self, query: dict) -> dict | None:
        return next((user for user in self.users if user["_id"] == query["_id"]), None)


class FakeFollowCollection:
    def __init__(self) -> None:
        self.relations: list[dict] = []

    async def find_one(self, query: dict) -> dict | None:
        return next(
            (
                relation
                for relation in self.relations
                if all(relation.get(key) == value for key, value in query.items())
            ),
            None,
        )

    async def update_one(
        self, query: dict, update: dict, upsert: bool = False
    ) -> SimpleNamespace:
        if await self.find_one(query) is None and upsert:
            self.relations.append(update["$setOnInsert"])
        return SimpleNamespace()

    async def delete_one(self, query: dict) -> SimpleNamespace:
        relation = await self.find_one(query)
        if relation is not None:
            self.relations.remove(relation)
        return SimpleNamespace(deleted_count=1 if relation is not None else 0)

    async def count_documents(self, query: dict) -> int:
        return sum(
            all(relation.get(key) == value for key, value in query.items())
            for relation in self.relations
        )


class FakeDatabase:
    def __init__(self, user_ids: list[ObjectId]) -> None:
        self.users = FakeUsersCollection(user_ids)
        self.user_follows = FakeFollowCollection()

    def __getitem__(self, name: str):
        if name == "users":
            return self.users
        if name == "user_follows":
            return self.user_follows
        raise AssertionError(f"Unexpected collection: {name}")


class SocialMutationTests(unittest.IsolatedAsyncioTestCase):
    async def test_follow_and_unfollow_are_persisted_and_idempotent(self) -> None:
        follower_id = ObjectId()
        followed_id = ObjectId()
        database = FakeDatabase([followed_id])
        context = SimpleNamespace(user={"sub": str(follower_id)})
        follow = """
            mutation Follow($userId: String!) {
              followUser(userId: $userId)
            }
        """
        unfollow = """
            mutation Unfollow($userId: String!) {
              unfollowUser(userId: $userId)
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            first_follow = await schema.execute(
                follow,
                variable_values={"userId": str(followed_id)},
                context_value=context,
            )
            repeated_follow = await schema.execute(
                follow,
                variable_values={"userId": str(followed_id)},
                context_value=context,
            )
            followed_relation_count = len(database.user_follows.relations)
            first_unfollow = await schema.execute(
                unfollow,
                variable_values={"userId": str(followed_id)},
                context_value=context,
            )
            repeated_unfollow = await schema.execute(
                unfollow,
                variable_values={"userId": str(followed_id)},
                context_value=context,
            )

        self.assertIsNone(first_follow.errors)
        self.assertIsNone(repeated_follow.errors)
        self.assertTrue(first_follow.data["followUser"])
        self.assertTrue(repeated_follow.data["followUser"])
        self.assertEqual(followed_relation_count, 1)
        self.assertEqual(len(database.user_follows.relations), 0)
        self.assertIsNone(first_unfollow.errors)
        self.assertIsNone(repeated_unfollow.errors)

    async def test_follow_rejects_self_missing_user_and_invalid_id(self) -> None:
        user_id = ObjectId()
        database = FakeDatabase([user_id])
        mutation = """
            mutation Follow($userId: String!) {
              followUser(userId: $userId)
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            self_follow = await schema.execute(
                mutation,
                variable_values={"userId": str(user_id)},
                context_value=SimpleNamespace(user={"sub": str(user_id)}),
            )
            missing_user = await schema.execute(
                mutation,
                variable_values={"userId": str(ObjectId())},
                context_value=SimpleNamespace(user={"sub": str(user_id)}),
            )
            invalid_id = await schema.execute(
                mutation,
                variable_values={"userId": "invalid"},
                context_value=SimpleNamespace(user={"sub": str(user_id)}),
            )

        self.assertIsNotNone(self_follow.errors)
        self.assertIsNotNone(missing_user.errors)
        self.assertIsNotNone(invalid_id.errors)
        self.assertEqual(database.user_follows.relations, [])


if __name__ == "__main__":
    unittest.main()
