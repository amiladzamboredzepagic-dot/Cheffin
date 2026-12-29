import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId

from app.graphql.schema import schema


class FakeCursor:
    def __init__(self, documents: list[dict]) -> None:
        self.documents = documents

    def sort(self, key: str, direction: int) -> "FakeCursor":
        self.documents.sort(key=lambda document: document[key], reverse=direction < 0)
        return self

    def __aiter__(self):
        return self._iterate()

    async def _iterate(self):
        for document in self.documents:
            yield document


class FakeCollection:
    def __init__(self, documents: list[dict] | None = None) -> None:
        self.documents = documents or []

    @staticmethod
    def matches(document: dict, query: dict) -> bool:
        return all(
            any(FakeCollection.matches(document, clause) for clause in value)
            if key == "$or"
            else document.get(key) in value["$in"]
            if isinstance(value, dict) and "$in" in value
            else document.get(key) == value
            for key, value in query.items()
        )

    async def find_one(self, query: dict, projection: dict | None = None) -> dict | None:
        return next(
            (
                document
                for document in self.documents
                if self.matches(document, query)
            ),
            None,
        )

    def find(self, query: dict) -> FakeCursor:
        return FakeCursor(
            [
                document
                for document in self.documents
                if self.matches(document, query)
            ]
        )

    def aggregate(self, pipeline: list[dict]) -> FakeCursor:
        recipe_ids = pipeline[0]["$match"]["recipe_id"]["$in"]
        counts: dict[str, int] = {}
        for document in self.documents:
            recipe_id = document.get("recipe_id")
            if recipe_id in recipe_ids:
                counts[recipe_id] = counts.get(recipe_id, 0) + 1
        return FakeCursor(
            [
                {"_id": recipe_id, "likes_count": count}
                for recipe_id, count in counts.items()
            ]
        )

    async def count_documents(self, query: dict) -> int:
        return sum(
            self.matches(document, query) for document in self.documents
        )

    async def update_one(
        self, query: dict, update: dict, upsert: bool = False
    ) -> SimpleNamespace:
        if await self.find_one(query) is None and upsert:
            self.documents.append(update["$setOnInsert"])
        return SimpleNamespace()

    async def delete_one(self, query: dict) -> SimpleNamespace:
        document = await self.find_one(query)
        if document is not None:
            self.documents.remove(document)
        return SimpleNamespace(deleted_count=1 if document else 0)


class FakeDatabase:
    def __init__(self, recipes: list[dict]) -> None:
        self.recipes = FakeCollection(recipes)
        self.recipe_likes = FakeCollection()
        self.user_follows = FakeCollection()
        self.users = FakeCollection()

    def __getitem__(self, name: str) -> FakeCollection:
        return getattr(self, name)


class RecipeLikeTests(unittest.IsolatedAsyncioTestCase):
    async def test_like_is_idempotent_and_status_is_returned_in_queries(self) -> None:
        owner_id = str(ObjectId())
        viewer_id = str(ObjectId())
        recipe_id = ObjectId()
        database = FakeDatabase(
            [
                {
                    "_id": recipe_id,
                    "owner_id": owner_id,
                    "is_private": False,
                    "title": "Public recipe",
                    "description": "",
                    "ingredients": ["rice"],
                    "steps": ["Cook"],
                    "prep_time_minutes": 20,
                    "servings": 2,
                    "meal_type": "dinner",
                    "created_at": datetime.now(timezone.utc),
                }
            ]
        )
        context = SimpleNamespace(user={"sub": viewer_id})
        mutation = """
            mutation SetRecipeLike($recipeId: String!, $liked: Boolean!) {
              setRecipeLike(recipeId: $recipeId, liked: $liked)
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            first_like = await schema.execute(
                mutation,
                variable_values={"recipeId": str(recipe_id), "liked": True},
                context_value=context,
            )
            repeated_like = await schema.execute(
                mutation,
                variable_values={"recipeId": str(recipe_id), "liked": True},
                context_value=context,
            )

        self.assertIsNone(first_like.errors)
        self.assertIsNone(repeated_like.errors)
        self.assertTrue(first_like.data["setRecipeLike"])
        self.assertTrue(repeated_like.data["setRecipeLike"])
        self.assertEqual(len(database.recipe_likes.documents), 1)

        with patch("app.recipes.schema.get_database", return_value=database):
            public = await schema.execute(
                "{ publicRecipes { id isLiked likesCount } }",
                context_value=context,
            )
            details = await schema.execute(
                "query Details($id: String!) { recipeDetails(recipeId: $id) { isLiked likesCount } }",
                variable_values={"id": str(recipe_id)},
                context_value=context,
            )

        self.assertIsNone(public.errors)
        self.assertEqual(public.data["publicRecipes"][0]["isLiked"], True)
        self.assertEqual(public.data["publicRecipes"][0]["likesCount"], 1)
        self.assertIsNone(details.errors)
        self.assertTrue(details.data["recipeDetails"]["isLiked"])
        self.assertEqual(details.data["recipeDetails"]["likesCount"], 1)

        with patch("app.graphql.social.get_database", return_value=database):
            unlike = await schema.execute(
                mutation,
                variable_values={"recipeId": str(recipe_id), "liked": False},
                context_value=context,
            )
            repeated_unlike = await schema.execute(
                mutation,
                variable_values={"recipeId": str(recipe_id), "liked": False},
                context_value=context,
            )

        self.assertIsNone(unlike.errors)
        self.assertIsNone(repeated_unlike.errors)
        self.assertFalse(unlike.data["setRecipeLike"])
        self.assertFalse(repeated_unlike.data["setRecipeLike"])
        self.assertEqual(database.recipe_likes.documents, [])

        with patch("app.recipes.schema.get_database", return_value=database):
            after_unlike = await schema.execute(
                "{ publicRecipes { likesCount } }",
                context_value=context,
            )

        self.assertIsNone(after_unlike.errors)
        self.assertEqual(after_unlike.data["publicRecipes"][0]["likesCount"], 0)

    async def test_like_rejects_own_private_and_invalid_recipes(self) -> None:
        owner_id = str(ObjectId())
        viewer_id = str(ObjectId())
        own_recipe_id = ObjectId()
        private_recipe_id = ObjectId()
        database = FakeDatabase(
            [
                {
                    "_id": own_recipe_id,
                    "owner_id": viewer_id,
                    "is_private": False,
                },
                {
                    "_id": private_recipe_id,
                    "owner_id": owner_id,
                    "is_private": True,
                },
            ]
        )
        mutation = """
            mutation SetRecipeLike($recipeId: String!, $liked: Boolean!) {
              setRecipeLike(recipeId: $recipeId, liked: $liked)
            }
        """

        with patch("app.graphql.social.get_database", return_value=database):
            own_recipe = await schema.execute(
                mutation,
                variable_values={"recipeId": str(own_recipe_id), "liked": True},
                context_value=SimpleNamespace(user={"sub": viewer_id}),
            )
            private_recipe = await schema.execute(
                mutation,
                variable_values={"recipeId": str(private_recipe_id), "liked": True},
                context_value=SimpleNamespace(user={"sub": viewer_id}),
            )
            invalid_id = await schema.execute(
                mutation,
                variable_values={"recipeId": "invalid", "liked": True},
                context_value=SimpleNamespace(user={"sub": viewer_id}),
            )

        self.assertIsNotNone(own_recipe.errors)
        self.assertIsNotNone(private_recipe.errors)
        self.assertIsNotNone(invalid_id.errors)
        self.assertEqual(database.recipe_likes.documents, [])


if __name__ == "__main__":
    unittest.main()
