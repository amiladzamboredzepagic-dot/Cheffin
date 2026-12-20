import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId

from app.graphql.schema import schema


class FakeCursor:
    def __init__(self, documents: list[dict]) -> None:
        self.documents = documents

    def sort(self, key: str, direction: int) -> "FakeCursor":
        self.documents.sort(
            key=lambda document: document[key],
            reverse=direction < 0,
        )
        return self

    def __aiter__(self):
        return self._iterate()

    async def _iterate(self):
        for document in self.documents:
            yield document


class FakeUsersCollection:
    def __init__(self, user_ids: list[ObjectId]) -> None:
        self.users = [
            {
                "_id": user_id,
                "first_name": None,
                "last_name": None,
                "profile_image": None,
            }
            for user_id in user_ids
        ]

    async def find_one(self, query: dict) -> dict | None:
        return next((user for user in self.users if user["_id"] == query["_id"]), None)

    def find(self, query: dict, projection: dict | None = None) -> FakeCursor:
        user_ids = query["_id"]["$in"]
        return FakeCursor([user for user in self.users if user["_id"] in user_ids])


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

    def find(self, query: dict) -> FakeCursor:
        return FakeCursor(
            [
                relation
                for relation in self.relations
                if all(
                    relation.get(key) == value for key, value in query.items()
                )
            ]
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

    async def test_my_following_returns_followed_profiles_newest_first(self) -> None:
        viewer_id = str(ObjectId())
        first_id = ObjectId()
        second_id = ObjectId()
        database = FakeDatabase([first_id, second_id])
        database.users.users[0].update(
            {"first_name": "Ava", "last_name": "Cook", "profile_image": "ava.png"}
        )
        database.users.users[1].update(
            {"first_name": "Maya", "last_name": "Green", "profile_image": None}
        )
        now = datetime.now(timezone.utc)
        database.user_follows.relations = [
            {
                "follower_id": viewer_id,
                "followed_id": str(first_id),
                "created_at": now - timedelta(days=1),
            },
            {
                "follower_id": viewer_id,
                "followed_id": str(second_id),
                "created_at": now,
            },
        ]
        query = """
            query MyFollowing {
              myFollowing { id firstName lastName profileImage }
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            result = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": viewer_id}),
            )
            anonymous = await schema.execute(
                query,
                context_value=SimpleNamespace(user=None),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(
            result.data["myFollowing"],
            [
                {
                    "id": str(second_id),
                    "firstName": "Maya",
                    "lastName": "Green",
                    "profileImage": None,
                },
                {
                    "id": str(first_id),
                    "firstName": "Ava",
                    "lastName": "Cook",
                    "profileImage": "ava.png",
                },
            ],
        )
        self.assertIsNotNone(anonymous.errors)

    async def test_my_followers_returns_profiles_of_followers(self) -> None:
        owner_id = str(ObjectId())
        first_id = ObjectId()
        second_id = ObjectId()
        database = FakeDatabase([first_id, second_id])
        database.users.users[0].update(
            {"first_name": "Ava", "last_name": "Cook", "profile_image": "ava.png"}
        )
        database.users.users[1].update(
            {"first_name": "Maya", "last_name": "Green", "profile_image": None}
        )
        now = datetime.now(timezone.utc)
        database.user_follows.relations = [
            {
                "follower_id": str(first_id),
                "followed_id": owner_id,
                "created_at": now - timedelta(days=1),
            },
            {
                "follower_id": str(second_id),
                "followed_id": owner_id,
                "created_at": now,
            },
        ]
        query = """
            query MyFollowers {
              myFollowers { id firstName lastName profileImage }
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            result = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": owner_id}),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(
            result.data["myFollowers"],
            [
                {
                    "id": str(second_id),
                    "firstName": "Maya",
                    "lastName": "Green",
                    "profileImage": None,
                },
                {
                    "id": str(first_id),
                    "firstName": "Ava",
                    "lastName": "Cook",
                    "profileImage": "ava.png",
                },
            ],
        )


if __name__ == "__main__":
    unittest.main()
