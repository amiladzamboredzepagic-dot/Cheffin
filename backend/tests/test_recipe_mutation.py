import unittest
from base64 import b64encode
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId

from app.graphql.schema import schema


class FakeRecipeCollection:
    def __init__(self) -> None:
        self.document: dict | None = None
        self.documents: list[dict] = []

    @staticmethod
    def matches(document: dict, query: dict) -> bool:
        return all(
            (
                any(FakeRecipeCollection.matches(document, clause) for clause in value)
                if key == "$or"
                else document.get(key) in value["$in"]
                if isinstance(value, dict) and "$in" in value
                else document.get(key) == value
            )
            for key, value in query.items()
        )

    async def insert_one(self, document: dict) -> SimpleNamespace:
        self.document = document
        inserted_id = ObjectId()
        self.documents.append({**document, "_id": inserted_id})
        return SimpleNamespace(inserted_id=inserted_id)

    async def find_one(self, query: dict, projection: dict | None = None) -> dict | None:
        return next(
            (
                document
                for document in self.documents
                if self.matches(document, query)
            ),
            None,
        )

    async def count_documents(self, query: dict) -> int:
        return sum(
            all(document.get(key) == value for key, value in query.items())
            for document in self.documents
        )

    def find(
        self, query: dict, projection: dict | None = None
    ) -> "FakeRecipeCursor":
        return FakeRecipeCursor(
            [
                document
                for document in self.documents
                if self.matches(document, query)
            ]
        )

    async def update_one(self, query: dict, update: dict) -> SimpleNamespace:
        for document in self.documents:
            if all(document.get(key) == value for key, value in query.items()):
                document.update(update["$set"])
                return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)

    async def delete_one(self, query: dict) -> SimpleNamespace:
        for index, document in enumerate(self.documents):
            if all(document.get(key) == value for key, value in query.items()):
                self.documents.pop(index)
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)

    async def delete_many(self, query: dict) -> SimpleNamespace:
        matching = [
            document
            for document in self.documents
            if all(document.get(key) == value for key, value in query.items())
        ]
        self.documents[:] = [
            document for document in self.documents if document not in matching
        ]
        return SimpleNamespace(deleted_count=len(matching))


class FakeRecipeCursor:
    def __init__(self, documents: list[dict]) -> None:
        self.documents = documents

    def sort(self, key: str, direction: int) -> "FakeRecipeCursor":
        self.documents.sort(key=lambda document: document[key], reverse=direction < 0)
        return self

    def __aiter__(self):
        return self._iterate()

    async def _iterate(self):
        for document in self.documents:
            yield document


class FakeUserMetadataCollection:
    def __init__(self) -> None:
        self.documents: list[dict] = []

    @staticmethod
    def matches(document: dict, query: dict) -> bool:
        return all(
            document.get(key) in value["$in"]
            if isinstance(value, dict) and "$in" in value
            else document.get(key) == value
            for key, value in query.items()
        )

    def find(self, query: dict) -> FakeRecipeCursor:
        return FakeRecipeCursor(
            [
                document
                for document in self.documents
                if self.matches(document, query)
            ]
        )

    def aggregate(self, pipeline: list[dict]) -> FakeRecipeCursor:
        recipe_ids = pipeline[0]["$match"]["recipe_id"]["$in"]
        counts: dict[str, int] = {}
        for document in self.documents:
            recipe_id = document.get("recipe_id")
            if recipe_id in recipe_ids:
                counts[recipe_id] = counts.get(recipe_id, 0) + 1
        return FakeRecipeCursor(
            [
                {"_id": recipe_id, "likes_count": count}
                for recipe_id, count in counts.items()
            ]
        )

    async def find_one(self, query: dict) -> dict | None:
        return next(
            (
                document
                for document in self.documents
                if self.matches(document, query)
            ),
            None,
        )

    async def count_documents(self, query: dict) -> int:
        return sum(
            all(document.get(key) == value for key, value in query.items())
            for document in self.documents
        )

    async def update_one(
        self,
        query: dict,
        update: dict,
        upsert: bool = False,
    ) -> SimpleNamespace:
        existing = await self.find_one(query)
        if existing is not None:
            return SimpleNamespace(upserted_id=None)
        if upsert:
            self.documents.append(
                {**update["$setOnInsert"], "_id": ObjectId()}
            )
        return SimpleNamespace(upserted_id=ObjectId() if upsert else None)


class FakeDatabase:
    def __init__(self) -> None:
        self.recipes = FakeRecipeCollection()
        self.saved_recipes = FakeRecipeCollection()
        self.dietary_preferences = FakeUserMetadataCollection()
        self.cuisines = FakeUserMetadataCollection()
        self.users = FakeRecipeCollection()
        self.user_follows = FakeUserMetadataCollection()
        self.recipe_likes = FakeUserMetadataCollection()
        self.meal_plan_entries = FakeRecipeCollection()

    def __getitem__(self, collection_name: str):
        if collection_name == "recipes":
            return self.recipes
        if collection_name == "saved_recipes":
            return self.saved_recipes
        if collection_name == "dietary_preferences":
            return self.dietary_preferences
        if collection_name == "cuisines":
            return self.cuisines
        if collection_name == "users":
            return self.users
        if collection_name == "user_follows":
            return self.user_follows
        if collection_name == "recipe_likes":
            return self.recipe_likes
        if collection_name == "meal_plan_entries":
            return self.meal_plan_entries
        raise AssertionError(f"Unexpected collection: {collection_name}")


class CreateRecipeMutationTests(unittest.IsolatedAsyncioTestCase):
    async def test_returns_recipe_metadata(self) -> None:
        result = await schema.execute(
            """
            {
              recipeMetadata {
                dietaryPreferences
                customDietaryPreferences
                cuisines
                customCuisines
                difficulties
              }
            }
            """,
            context_value=SimpleNamespace(user=None),
        )

        self.assertIsNone(result.errors)
        self.assertEqual(
            result.data["recipeMetadata"],
            {
                "dietaryPreferences": [
                    "vegetarian",
                    "vegan",
                    "glutenFree",
                    "dairyFree",
                    "highProtein",
                ],
                "customDietaryPreferences": [],
                "cuisines": ["italian", "mediterranean", "asian", "mexican"],
                "customCuisines": [],
                "difficulties": ["easy", "medium", "hard"],
            },
        )

    async def test_custom_cuisines_are_private_and_deduplicated(self) -> None:
        database = FakeDatabase()
        mutation = """
            mutation AddCuisine($cuisine: String!) {
              addCuisine(cuisine: $cuisine)
            }
        """
        query = """
            {
              recipeMetadata {
                customCuisines
              }
            }
        """

        with patch("app.recipes.schema.get_database", return_value=database):
            added = await schema.execute(
                mutation,
                variable_values={"cuisine": "Korean"},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            duplicate = await schema.execute(
                mutation,
                variable_values={"cuisine": " korean "},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            owner_metadata = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            other_metadata = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": "other"}),
            )

        self.assertIsNone(added.errors)
        self.assertEqual(added.data["addCuisine"], "Korean")
        self.assertIsNone(duplicate.errors)
        self.assertEqual(duplicate.data["addCuisine"], "Korean")
        self.assertEqual(
            owner_metadata.data["recipeMetadata"]["customCuisines"],
            ["Korean"],
        )
        self.assertEqual(
            other_metadata.data["recipeMetadata"]["customCuisines"],
            [],
        )

    async def test_custom_dietary_preferences_are_private_and_deduplicated(self) -> None:
        database = FakeDatabase()
        mutation = """
            mutation AddPreference($preference: String!) {
              addDietaryPreference(preference: $preference)
            }
        """
        query = """
            {
              recipeMetadata {
                customDietaryPreferences
              }
            }
        """

        with patch("app.recipes.schema.get_database", return_value=database):
            added = await schema.execute(
                mutation,
                variable_values={"preference": "Low carb"},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            duplicate = await schema.execute(
                mutation,
                variable_values={"preference": " low CARB "},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            owner_metadata = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            other_metadata = await schema.execute(
                query,
                context_value=SimpleNamespace(user={"sub": "other"}),
            )

        self.assertIsNone(added.errors)
        self.assertEqual(added.data["addDietaryPreference"], "Low carb")
        self.assertIsNone(duplicate.errors)
        self.assertEqual(duplicate.data["addDietaryPreference"], "Low carb")
        self.assertEqual(
            owner_metadata.data["recipeMetadata"]["customDietaryPreferences"],
            ["Low carb"],
        )
        self.assertEqual(
            other_metadata.data["recipeMetadata"]["customDietaryPreferences"],
            [],
        )

    async def test_persists_and_returns_recipe_taxonomy(self) -> None:
        database = FakeDatabase()
        create = """
            mutation CreateRecipe($input: CreateRecipeInput!) {
              createRecipe(input: $input) {
                mealType
                dietaryPreferences
                cuisine
                difficulty
                nutrition {
                  caloriesKcal
                  proteinG
                  carbohydratesG
                  fiberG
                  fatG
                  sodiumMg
                  source
                }
              }
            }
        """
        recipe_input = {
            "title": "Berry tart",
            "ingredients": ["berries"],
            "prepTimeMinutes": 40,
            "servings": 6,
            "mealType": "dessert",
            "dietaryPreferences": ["low carb", "whole30"],
            "cuisine": "Korean fusion",
            "difficulty": "medium",
            "nutrition": {
                "caloriesKcal": 430,
                "proteinG": 25.5,
                "carbohydratesG": 48,
                "fiberG": 7,
                "fatG": 12,
                "sodiumMg": 640,
            },
            "publish": True,
        }

        with patch("app.recipes.schema.get_database", return_value=database):
            created = await schema.execute(
                create,
                variable_values={"input": recipe_input},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            mine = await schema.execute(
                """
                { myRecipes {
                    ingredients steps mealType
                    dietaryPreferences cuisine difficulty
                    nutrition {
                        caloriesKcal proteinG carbohydratesG fiberG fatG sodiumMg source
                    }
                } }
                """,
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            public = await schema.execute(
                """
                { publicRecipes {
                    mealType dietaryPreferences cuisine difficulty
                    nutrition {
                        caloriesKcal proteinG carbohydratesG fiberG fatG sodiumMg source
                    }
                } }
                """,
                context_value=SimpleNamespace(user=None),
            )
            details = await schema.execute(
                """
                query RecipeDetails($recipeId: String!) {
                  recipeDetails(recipeId: $recipeId) {
                    nutrition {
                      caloriesKcal proteinG carbohydratesG fiberG fatG sodiumMg source
                    }
                  }
                }
                """,
                variable_values={
                    "recipeId": str(database.recipes.documents[0]["_id"])
                },
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            invalid_nutrition = await schema.execute(
                create,
                variable_values={
                    "input": {
                        **recipe_input,
                        "nutrition": {"proteinG": -1},
                    }
                },
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )

        self.assertIsNone(created.errors)
        self.assertEqual(
            created.data["createRecipe"],
            {
                "mealType": "dessert",
                "dietaryPreferences": ["low carb", "whole30"],
                "cuisine": "Korean fusion",
                "difficulty": "medium",
                "nutrition": {
                    "caloriesKcal": 430,
                    "proteinG": 25.5,
                    "carbohydratesG": 48,
                    "fiberG": 7,
                    "fatG": 12,
                    "sodiumMg": 640,
                    "source": "creator_entered",
                },
            },
        )
        self.assertEqual(
            database.recipes.document["nutrition"],
            {
                "calories_kcal": 430,
                "protein_g": 25.5,
                "carbohydrates_g": 48,
                "fiber_g": 7,
                "fat_g": 12,
                "sodium_mg": 640,
                "source": "creator_entered",
            },
        )
        self.assertEqual(
            database.recipes.document["dietary_preferences"],
            ["low carb", "whole30"],
        )
        self.assertEqual(database.recipes.document["cuisine"], "Korean fusion")
        self.assertEqual(database.recipes.document["difficulty"], "medium")
        self.assertIsNone(mine.errors)
        self.assertEqual(
            mine.data["myRecipes"][0],
            {
                "ingredients": ["berries"],
                "steps": [],
                "mealType": "dessert",
                "dietaryPreferences": ["low carb", "whole30"],
                "cuisine": "Korean fusion",
                "difficulty": "medium",
                "nutrition": {
                    "caloriesKcal": 430,
                    "proteinG": 25.5,
                    "carbohydratesG": 48,
                    "fiberG": 7,
                    "fatG": 12,
                    "sodiumMg": 640,
                    "source": "creator_entered",
                },
            },
        )
        self.assertIsNone(public.errors)
        self.assertEqual(
            public.data["publicRecipes"][0],
            {
                "mealType": "dessert",
                "dietaryPreferences": ["low carb", "whole30"],
                "cuisine": "Korean fusion",
                "difficulty": "medium",
                "nutrition": {
                    "caloriesKcal": 430,
                    "proteinG": 25.5,
                    "carbohydratesG": 48,
                    "fiberG": 7,
                    "fatG": 12,
                    "sodiumMg": 640,
                    "source": "creator_entered",
                },
            },
        )
        self.assertIsNone(details.errors)
        self.assertEqual(
            details.data["recipeDetails"]["nutrition"],
            created.data["createRecipe"]["nutrition"],
        )
        self.assertIsNotNone(invalid_nutrition.errors)
        self.assertEqual(
            invalid_nutrition.errors[0].extensions["code"],
            "BAD_USER_INPUT",
        )
        self.assertEqual(len(database.recipes.documents), 1)

    async def test_publishing_is_owner_only_and_public_listing_excludes_drafts(self) -> None:
        database = FakeDatabase()
        create = """
            mutation Create($input: CreateRecipeInput!) {
              createRecipe(input: $input) { id isPrivate }
            }
        """
        publish = """
            mutation Publish($id: String!) { publishRecipe(recipeId: $id) }
        """
        recipe_input = {
            "title": "Tomato soup",
            "ingredients": ["2 tomatoes"],
            "steps": ["Cook"],
            "prepTimeMinutes": 20,
            "servings": 2,
            "mealType": "lunch",
        }
        with patch("app.recipes.schema.get_database", return_value=database):
            draft = await schema.execute(
                create, variable_values={"input": recipe_input},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            direct = await schema.execute(
                create, variable_values={"input": {**recipe_input, "publish": True}},
                context_value=SimpleNamespace(user={"sub": "other"}),
            )
            recipe_id = draft.data["createRecipe"]["id"]
            rejected = await schema.execute(
                publish, variable_values={"id": recipe_id},
                context_value=SimpleNamespace(user={"sub": "other"}),
            )
            anonymous = await schema.execute(
                publish, variable_values={"id": recipe_id},
                context_value=SimpleNamespace(user=None),
            )
            invalid = await schema.execute(
                publish, variable_values={"id": "invalid"},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            before = await schema.execute(
                "{ publicRecipes { id ingredients steps } }",
                context_value=SimpleNamespace(user=None),
            )
            published = await schema.execute(
                publish, variable_values={"id": recipe_id},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            after = await schema.execute(
                "{ publicRecipes { id ingredients steps } }",
                context_value=SimpleNamespace(user=None),
            )
            mine = await schema.execute(
                "{ myRecipes { id isPrivate } }",
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            direct_mine = await schema.execute(
                "{ myRecipes { id isPrivate } }",
                context_value=SimpleNamespace(user={"sub": "other"}),
            )

        self.assertIsNone(draft.errors)
        self.assertTrue(draft.data["createRecipe"]["isPrivate"])
        self.assertIsNone(direct.errors)
        self.assertFalse(direct.data["createRecipe"]["isPrivate"])
        self.assertIsNotNone(rejected.errors)
        self.assertIsNotNone(anonymous.errors)
        self.assertIsNotNone(invalid.errors)
        self.assertIsNone(before.errors)
        self.assertEqual([item["id"] for item in before.data["publicRecipes"]], [direct.data["createRecipe"]["id"]])
        self.assertIsNone(published.errors)
        self.assertTrue(published.data["publishRecipe"])
        self.assertIsNone(after.errors)
        self.assertEqual(len(after.data["publicRecipes"]), 2)
        self.assertEqual(after.data["publicRecipes"][0]["ingredients"], ["2 tomatoes"])
        self.assertEqual(after.data["publicRecipes"][0]["steps"], ["Cook"])
        self.assertFalse(mine.data["myRecipes"][0]["isPrivate"])
        self.assertEqual(
            direct_mine.data["myRecipes"][0]["id"], direct.data["createRecipe"]["id"]
        )
        self.assertFalse(direct_mine.data["myRecipes"][0]["isPrivate"])

    async def test_update_recipe_is_owner_only_and_preserves_photo_and_visibility(
        self,
    ) -> None:
        database = FakeDatabase()
        recipe_id = ObjectId()
        original_photo = {
            "content_type": "image/png",
            "data": b"\x89PNG\r\n\x1a\noriginal",
        }
        database.recipes.documents.append(
            {
                "_id": recipe_id,
                "owner_id": "owner",
                "title": "Original",
                "description": "",
                "ingredients": ["flour"],
                "steps": [],
                "prep_time_minutes": 20,
                "servings": 2,
                "meal_type": "lunch",
                "dietary_preferences": [],
                "cuisine": None,
                "difficulty": None,
                "photo": original_photo,
                "collection_id": None,
                "is_private": False,
                "created_at": datetime.now(timezone.utc),
            }
        )
        mutation = """
            mutation UpdateRecipe($id: String!, $input: UpdateRecipeInput!) {
              updateRecipe(recipeId: $id, input: $input)
            }
        """
        variables = {
            "id": str(recipe_id),
            "input": {
                "title": "Updated",
                "description": "A better recipe",
                "ingredients": ["flour", "water"],
                "steps": ["Mix"],
                "prepTimeMinutes": 35,
                "servings": 4,
                "mealType": "dinner",
                "dietaryPreferences": ["vegan"],
                "cuisine": "Italian",
                "difficulty": "easy",
                "collectionId": None,
                "nutrition": {
                    "proteinG": 32,
                    "fiberG": 8.5,
                },
            },
        }

        with patch("app.recipes.schema.get_database", return_value=database):
            rejected = await schema.execute(
                mutation,
                variable_values=variables,
                context_value=SimpleNamespace(user={"sub": "other"}),
            )
            updated = await schema.execute(
                mutation,
                variable_values=variables,
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )

        self.assertIsNotNone(rejected.errors)
        self.assertIsNone(updated.errors)
        self.assertTrue(updated.data["updateRecipe"])
        recipe = database.recipes.documents[0]
        self.assertEqual(recipe["title"], "Updated")
        self.assertEqual(recipe["ingredients"], ["flour", "water"])
        self.assertEqual(recipe["meal_type"], "dinner")
        self.assertEqual(
            recipe["nutrition"],
            {
                "protein_g": 32,
                "fiber_g": 8.5,
                "source": "creator_entered",
            },
        )
        self.assertEqual(recipe["photo"], original_photo)
        self.assertFalse(recipe["is_private"])

    async def test_delete_recipe_is_owner_only_and_removes_saved_references(self) -> None:
        database = FakeDatabase()
        recipe_id = ObjectId()
        other_recipe_id = ObjectId()
        database.recipes.documents.extend(
            [
                {"_id": recipe_id, "owner_id": "owner"},
                {"_id": other_recipe_id, "owner_id": "other"},
            ]
        )
        database.saved_recipes.documents.extend(
            [
                {"owner_id": "owner", "recipe_id": recipe_id},
                {"owner_id": "reader", "recipe_id": recipe_id},
                {"owner_id": "owner", "recipe_id": other_recipe_id},
            ]
        )
        database.meal_plan_entries.documents.append(
            {
                "_id": ObjectId(),
                "owner_id": "owner",
                "recipe_id": recipe_id,
            }
        )
        mutation = """
            mutation DeleteRecipe($id: String!) {
              deleteRecipe(recipeId: $id)
            }
        """
        variables = {"id": str(recipe_id)}

        with patch("app.recipes.schema.get_database", return_value=database):
            rejected = await schema.execute(
                mutation,
                variable_values=variables,
                context_value=SimpleNamespace(user={"sub": "other"}),
            )
            deleted = await schema.execute(
                mutation,
                variable_values=variables,
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )

        self.assertIsNotNone(rejected.errors)
        self.assertIsNone(deleted.errors)
        self.assertTrue(deleted.data["deleteRecipe"])
        self.assertEqual(
            [document["_id"] for document in database.recipes.documents],
            [other_recipe_id],
        )
        self.assertEqual(
            [document["recipe_id"] for document in database.saved_recipes.documents],
            [other_recipe_id],
        )
        self.assertEqual(database.meal_plan_entries.documents, [])

    async def test_saves_recipe_as_private_to_authenticated_user(self) -> None:
        database = FakeDatabase()
        query = """
            mutation CreateRecipe($input: CreateRecipeInput!) {
              createRecipe(input: $input) {
                id
                title
                isPrivate
                imageUrl
              }
            }
        """

        with patch("app.recipes.schema.get_database", return_value=database):
            result = await schema.execute(
                query,
                variable_values={
                    "input": {
                        "title": "Tomato soup",
                        "description": "",
                        "ingredients": ["2 tomatoes"],
                        "steps": [],
                        "prepTimeMinutes": 20,
                        "servings": 2,
                        "mealType": "lunch",
                        "imageUrl": "https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg",
                    }
                },
                context_value=SimpleNamespace(user={"sub": "user-123"}),
            )
            listed = await schema.execute(
                """
                { myRecipes {
                    id title imageUrl
                    ingredientDetails { name amount unit }
                } }
                """,
                context_value=SimpleNamespace(user={"sub": "user-123"}),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(result.data["createRecipe"]["title"], "Tomato soup")
        self.assertTrue(result.data["createRecipe"]["isPrivate"])
        self.assertEqual(database.recipes.document["owner_id"], "user-123")
        self.assertTrue(database.recipes.document["is_private"])
        self.assertEqual(
            database.recipes.document["image_url"],
            "https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg",
        )
        self.assertIsNone(database.recipes.document["collection_id"])
        self.assertIsNone(listed.errors)
        self.assertEqual(listed.data["myRecipes"][0]["id"], result.data["createRecipe"]["id"])
        self.assertEqual(
            listed.data["myRecipes"][0]["imageUrl"],
            "https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg",
        )
        self.assertEqual(
            listed.data["myRecipes"][0]["ingredientDetails"],
            [{"name": "2 tomatoes", "amount": None, "unit": None}],
        )

    async def test_round_trips_structured_ingredient_details(self) -> None:
        database = FakeDatabase()
        create = """
            mutation Create($input: CreateRecipeInput!) {
              createRecipe(input: $input) { id }
            }
        """
        update = """
            mutation Update($id: String!, $input: UpdateRecipeInput!) {
              updateRecipe(recipeId: $id, input: $input)
            }
        """
        recipe_input = {
            "title": "Quinoa bowl",
            "ingredients": ["1.5 cup cooked quinoa"],
            "ingredientDetails": [
                {"name": "cooked quinoa", "amount": 1.5, "unit": "cup"}
            ],
            "prepTimeMinutes": 20,
            "servings": 2,
            "mealType": "lunch",
        }

        with patch("app.recipes.schema.get_database", return_value=database):
            created = await schema.execute(
                create,
                variable_values={"input": recipe_input},
                context_value=SimpleNamespace(user={"sub": "user-123"}),
            )
            recipe_id = created.data["createRecipe"]["id"]
            updated = await schema.execute(
                update,
                variable_values={
                    "id": recipe_id,
                    "input": {
                        **recipe_input,
                        "ingredientDetails": [
                            {"name": "cooked quinoa", "amount": 2, "unit": "cups"}
                        ],
                        "ingredients": ["2 cups cooked quinoa"],
                    },
                },
                context_value=SimpleNamespace(user={"sub": "user-123"}),
            )
            listed = await schema.execute(
                """
                { myRecipes {
                    ingredientDetails { name amount unit }
                } }
                """,
                context_value=SimpleNamespace(user={"sub": "user-123"}),
            )

        self.assertIsNone(created.errors)
        self.assertIsNone(updated.errors)
        self.assertIsNone(listed.errors)
        self.assertEqual(
            database.recipes.documents[0]["ingredient_details"],
            [{"name": "cooked quinoa", "amount": 2.0, "unit": "cups"}],
        )
        self.assertEqual(
            listed.data["myRecipes"][0]["ingredientDetails"],
            [{"name": "cooked quinoa", "amount": 2.0, "unit": "cups"}],
        )

    async def test_lists_only_current_users_recipes_newest_first(self) -> None:
        database = FakeDatabase()
        photo = b"\x89PNG\r\n\x1a\nexample"
        database.recipes.documents = [
            {
                "_id": ObjectId(),
                "owner_id": owner,
                "title": title,
                "description": "",
                "prep_time_minutes": 20,
                "servings": 2,
                "photo": recipe_photo,
                "created_at": datetime(2026, 1, day, tzinfo=timezone.utc),
            }
            for owner, title, day, recipe_photo in [
                ("user-1", "Older", 1, None),
                ("user-2", "Private", 3, None),
                ("user-1", "Newer", 2, {"content_type": "image/png", "data": photo}),
            ]
        ]
        query = """
            { myRecipes {
                id title description prepTimeMinutes servings dietaryPreferences cuisine difficulty photoContentType photoBase64 isPrivate collectionId
            } }
        """

        with patch("app.recipes.schema.get_database", return_value=database):
            result = await schema.execute(
                query, context_value=SimpleNamespace(user={"sub": "user-1"})
            )
            unauthenticated = await schema.execute(
                query, context_value=SimpleNamespace(user=None)
            )
            empty = await schema.execute(
                query, context_value=SimpleNamespace(user={"sub": "user-3"})
            )
            public = await schema.execute(
                "{ publicRecipes { id } }", context_value=SimpleNamespace(user=None)
            )

        self.assertIsNone(result.errors)
        recipes = result.data["myRecipes"]
        self.assertEqual([recipe["title"] for recipe in recipes], ["Newer", "Older"])
        self.assertEqual(recipes[0]["photoBase64"], b64encode(photo).decode("ascii"))
        self.assertEqual(recipes[0]["photoContentType"], "image/png")
        self.assertIsNone(recipes[1]["photoBase64"])
        self.assertIsNone(recipes[1]["photoContentType"])
        self.assertEqual(recipes[0]["prepTimeMinutes"], 20)
        self.assertEqual(recipes[0]["servings"], 2)
        self.assertEqual(recipes[0]["dietaryPreferences"], [])
        self.assertIsNone(recipes[0]["cuisine"])
        self.assertIsNone(recipes[0]["difficulty"])
        self.assertTrue(all(recipe["isPrivate"] for recipe in recipes))
        self.assertTrue(all(recipe["collectionId"] is None for recipe in recipes))
        self.assertIsNotNone(unauthenticated.errors)
        self.assertIsNone(empty.errors)
        self.assertEqual(empty.data["myRecipes"], [])
        self.assertIsNone(public.errors)
        self.assertEqual(public.data["publicRecipes"], [])

    async def test_public_recipes_identifies_ownership_for_current_viewer(self) -> None:
        database = FakeDatabase()
        now = datetime.now(timezone.utc)
        base_recipe = {
            "description": "A recipe",
            "ingredients": ["beans"],
            "steps": ["Cook"],
            "prep_time_minutes": 20,
            "servings": 2,
            "meal_type": "lunch",
            "photo": None,
            "created_at": now,
        }
        database.recipes.documents = [
            {
                **base_recipe,
                "created_at": now,
                "_id": ObjectId(),
                "owner_id": "owner-1",
                "title": "Mine",
                "is_private": False,
            },
            {
                **base_recipe,
                "created_at": now - timedelta(days=2),
                "_id": ObjectId(),
                "owner_id": "owner-2",
                "title": "Other",
                "is_private": False,
            },
            {
                **base_recipe,
                "created_at": now - timedelta(days=1),
                "_id": ObjectId(),
                "title": "No owner",
                "is_private": False,
            },
            {
                **base_recipe,
                "_id": ObjectId(),
                "owner_id": "owner-1",
                "title": "Private",
                "is_private": True,
            },
        ]
        database.user_follows.documents = [
            {"follower_id": "owner-1", "followed_id": "owner-2"}
        ]
        query = "{ publicRecipes { title isMine isFollowed } }"

        with patch("app.recipes.schema.get_database", return_value=database):
            owner = await schema.execute(
                query, context_value=SimpleNamespace(user={"sub": "owner-1"})
            )
            anonymous = await schema.execute(
                query, context_value=SimpleNamespace(user=None)
            )

        self.assertIsNone(owner.errors)
        self.assertEqual(
            owner.data["publicRecipes"],
            [
                {"title": "Other", "isMine": False, "isFollowed": True},
                {"title": "Mine", "isMine": True, "isFollowed": False},
                {"title": "No owner", "isMine": False, "isFollowed": False},
            ],
        )
        self.assertIsNone(anonymous.errors)
        self.assertEqual(
            anonymous.data["publicRecipes"],
            [
                {"title": "Mine", "isMine": False, "isFollowed": False},
                {"title": "No owner", "isMine": False, "isFollowed": False},
                {"title": "Other", "isMine": False, "isFollowed": False},
            ],
        )

    async def test_creator_profile_requires_auth_and_only_lists_published_recipes(self) -> None:
        database = FakeDatabase()
        creator_id = ObjectId()
        viewer_id = ObjectId()
        another_viewer_id = ObjectId()
        database.users.documents = [{
            "_id": creator_id,
            "first_name": "Ava",
            "last_name": "Cook",
            "profile_image": "data:image/png;base64,example",
            "email": "private@example.test",
        }]
        followed_user_id = ObjectId()
        database.users.documents.append(
            {
                "_id": followed_user_id,
                "first_name": "Maya",
                "last_name": "Green",
                "profile_image": None,
            }
        )
        database.users.documents.extend(
            [
                {
                    "_id": viewer_id,
                    "first_name": "Noah",
                    "last_name": "Cook",
                    "profile_image": None,
                },
                {
                    "_id": another_viewer_id,
                    "first_name": "Lina",
                    "last_name": "Green",
                    "profile_image": "lina.png",
                },
            ]
        )
        now = datetime.now(timezone.utc)
        database.user_follows.documents = [
            {
                "follower_id": str(viewer_id),
                "followed_id": str(creator_id),
                "created_at": now - timedelta(days=1),
            },
            {
                "follower_id": str(another_viewer_id),
                "followed_id": str(creator_id),
                "created_at": now,
            },
            {
                "follower_id": str(creator_id),
                "followed_id": str(followed_user_id),
                "created_at": datetime.now(timezone.utc),
            },
        ]
        base = {
            "description": "A recipe",
            "ingredients": ["beans"],
            "steps": ["Cook"],
            "prep_time_minutes": 20,
            "servings": 2,
            "meal_type": "lunch",
            "photo": None,
            "created_at": datetime.now(timezone.utc),
        }
        database.recipes.documents = [
            {**base, "_id": ObjectId(), "owner_id": str(creator_id), "title": "Public", "is_private": False},
            {**base, "_id": ObjectId(), "owner_id": str(creator_id), "title": "Private", "is_private": True},
            {**base, "_id": ObjectId(), "owner_id": str(ObjectId()), "title": "Other", "is_private": False},
        ]
        query = """
            query Profile($id: String!) {
              userProfile(userId: $id) {
                id firstName lastName profileImage isMine isFollowing followersCount
                following { id firstName lastName profileImage }
                followers { id firstName lastName profileImage }
                recipes { title isMine }
              }
            }
        """
        with patch("app.recipes.schema.get_database", return_value=database):
            visitor = await schema.execute(
                query,
                variable_values={"id": str(creator_id)},
                context_value=SimpleNamespace(user={"sub": str(viewer_id)}),
            )
            owner = await schema.execute(
                query,
                variable_values={"id": str(creator_id)},
                context_value=SimpleNamespace(user={"sub": str(creator_id)}),
            )
            anonymous = await schema.execute(
                query,
                variable_values={"id": str(creator_id)},
                context_value=SimpleNamespace(user=None),
            )
            invalid = await schema.execute(
                query,
                variable_values={"id": "invalid"},
                context_value=SimpleNamespace(user={"sub": str(viewer_id)}),
            )
            missing = await schema.execute(
                query,
                variable_values={"id": str(ObjectId())},
                context_value=SimpleNamespace(user={"sub": "viewer"}),
            )

        self.assertIsNone(visitor.errors)
        self.assertEqual(visitor.data["userProfile"], {
            "id": str(creator_id),
            "firstName": "Ava",
            "lastName": "Cook",
            "profileImage": "data:image/png;base64,example",
            "isMine": False,
            "isFollowing": True,
            "followersCount": 2,
            "following": [{
                "id": str(followed_user_id),
                "firstName": "Maya",
                "lastName": "Green",
                "profileImage": None,
            }],
            "followers": [
                {
                    "id": str(another_viewer_id),
                    "firstName": "Lina",
                    "lastName": "Green",
                    "profileImage": "lina.png",
                },
                {
                    "id": str(viewer_id),
                    "firstName": "Noah",
                    "lastName": "Cook",
                    "profileImage": None,
                },
            ],
            "recipes": [{"title": "Public", "isMine": False}],
        })
        self.assertIsNone(owner.errors)
        self.assertTrue(owner.data["userProfile"]["isMine"])
        self.assertFalse(owner.data["userProfile"]["isFollowing"])
        self.assertEqual(owner.data["userProfile"]["followersCount"], 2)
        self.assertEqual(owner.data["userProfile"]["recipes"], [{"title": "Public", "isMine": True}])
        self.assertIsNotNone(anonymous.errors)
        self.assertIsNone(invalid.data["userProfile"])
        self.assertIsNone(missing.data["userProfile"])

    async def test_youtube_source_survives_edit_and_is_visible_in_details(self) -> None:
        database = FakeDatabase()
        source_url = "https://www.youtube.com/watch?v=abcdefghijk"
        recipe_input = {
            "title": "Imported recipe",
            "ingredients": ["beans"],
            "steps": ["Cook"],
            "prepTimeMinutes": 20,
            "servings": 2,
            "mealType": "lunch",
            "sourceUrl": source_url,
            "publish": True,
        }
        with patch("app.recipes.schema.get_database", return_value=database):
            created = await schema.execute(
                """mutation Create($input: CreateRecipeInput!) {
                    createRecipe(input: $input) { id }
                }""",
                variable_values={"input": recipe_input},
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            self.assertIsNone(created.errors)
            recipe_id = created.data["createRecipe"]["id"]
            updated = await schema.execute(
                """mutation Update($id: String!, $input: UpdateRecipeInput!) {
                    updateRecipe(recipeId: $id, input: $input)
                }""",
                variable_values={
                    "id": recipe_id,
                    "input": {
                        key: value for key, value in recipe_input.items()
                        if key not in ("sourceUrl", "publish")
                    },
                },
                context_value=SimpleNamespace(user={"sub": "owner"}),
            )
            self.assertIsNone(updated.errors)
            for user in ({"sub": "owner"}, None):
                with self.subTest(user=user):
                    details = await schema.execute(
                        """query Details($id: String!) {
                            recipeDetails(recipeId: $id) { sourceUrl }
                        }""",
                        variable_values={"id": recipe_id},
                        context_value=SimpleNamespace(user=user),
                    )
                    self.assertIsNone(details.errors)
                    self.assertEqual(details.data["recipeDetails"]["sourceUrl"], source_url)

    async def test_legacy_youtube_thumbnail_recovers_source_in_details(self) -> None:
        database = FakeDatabase()
        recipe_id = ObjectId()
        database.recipes.documents.append({
            "_id": recipe_id,
            "owner_id": "owner",
            "title": "Legacy recipe",
            "prep_time_minutes": 20,
            "servings": 2,
            "image_url": "https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg",
            "is_private": False,
        })
        query = """query Details($id: String!) {
            recipeDetails(recipeId: $id) { sourceUrl }
        }"""
        with patch("app.recipes.schema.get_database", return_value=database):
            result = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )
            self.assertIsNone(result.errors)
            self.assertEqual(
                result.data["recipeDetails"]["sourceUrl"],
                "https://www.youtube.com/watch?v=abcdefghijk",
            )
            database.recipes.documents[0]["source_url"] = None
            result = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )
            self.assertIsNone(result.errors)
            self.assertIsNone(result.data["recipeDetails"]["sourceUrl"])
            del database.recipes.documents[0]["source_url"]
            database.recipes.documents[0]["image_url"] = "https://example.com/image.jpg"
            result = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )
            self.assertIsNone(result.errors)
            self.assertIsNone(result.data["recipeDetails"]["sourceUrl"])

    async def test_recipe_details_fetches_by_id_and_respects_visibility(self) -> None:
        database = FakeDatabase()
        private_id = ObjectId()
        public_id = ObjectId()
        base_recipe = {
            "description": "A recipe",
            "ingredients": ["beans"],
            "steps": ["Cook"],
            "prep_time_minutes": 20,
            "servings": 2,
            "meal_type": "lunch",
            "dietary_preferences": ["vegan"],
            "cuisine": None,
            "difficulty": "easy",
            "image_url": None,
            "photo": None,
        }
        database.recipes.documents = [
            {
                **base_recipe,
                "_id": private_id,
                "owner_id": "owner-1",
                "title": "Private recipe",
                "is_private": True,
            },
            {
                **base_recipe,
                "_id": public_id,
                "owner_id": "owner-1",
                "title": "Published recipe",
                "is_private": False,
            },
        ]
        query = """
            query RecipeDetails($id: String!) {
              recipeDetails(recipeId: $id) {
                id title description ingredients steps prepTimeMinutes servings
                mealType dietaryPreferences cuisine difficulty imageUrl
                photoContentType photoBase64 isPrivate isMine
              }
            }
        """

        with patch("app.recipes.schema.get_database", return_value=database):
            owner_private = await schema.execute(
                query,
                variable_values={"id": str(private_id)},
                context_value=SimpleNamespace(user={"sub": "owner-1"}),
            )
            other_private = await schema.execute(
                query,
                variable_values={"id": str(private_id)},
                context_value=SimpleNamespace(user={"sub": "owner-2"}),
            )
            anonymous_public = await schema.execute(
                query,
                variable_values={"id": str(public_id)},
                context_value=SimpleNamespace(user=None),
            )

        self.assertIsNone(owner_private.errors)
        self.assertEqual(
            owner_private.data["recipeDetails"],
            {
                "id": str(private_id),
                "title": "Private recipe",
                "description": "A recipe",
                "ingredients": ["beans"],
                "steps": ["Cook"],
                "prepTimeMinutes": 20,
                "servings": 2,
                "mealType": "lunch",
                "dietaryPreferences": ["vegan"],
                "cuisine": None,
                "difficulty": "easy",
                "imageUrl": None,
                "photoContentType": None,
                "photoBase64": None,
                "isPrivate": True,
                "isMine": True,
            },
        )
        self.assertIsNone(other_private.errors)
        self.assertIsNone(other_private.data["recipeDetails"])
        self.assertIsNone(anonymous_public.errors)
        self.assertEqual(
            anonymous_public.data["recipeDetails"],
            {
                "id": str(public_id),
                "title": "Published recipe",
                "description": "A recipe",
                "ingredients": ["beans"],
                "steps": ["Cook"],
                "prepTimeMinutes": 20,
                "servings": 2,
                "mealType": "lunch",
                "dietaryPreferences": ["vegan"],
                "cuisine": None,
                "difficulty": "easy",
                "imageUrl": None,
                "photoContentType": None,
                "photoBase64": None,
                "isPrivate": False,
                "isMine": False,
            },
        )

    async def test_published_recipe_exposes_creator_profile(self) -> None:
        database = FakeDatabase()
        creator_id = ObjectId()
        recipe_id = ObjectId()
        database.users.documents = [{
            "_id": creator_id,
            "first_name": "Ava",
            "last_name": "Cook",
            "profile_image": "data:image/png;base64,example",
            "email": "private@example.test",
        }]
        database.recipes.documents = [{
            "_id": recipe_id,
            "owner_id": str(creator_id),
            "title": "Soup",
            "prep_time_minutes": 20,
            "servings": 2,
            "is_private": False,
        }]
        query = """
            query RecipeDetails($id: String!) {
              recipeDetails(recipeId: $id) {
                creator { id firstName lastName profileImage }
              }
            }
        """
        with patch("app.recipes.schema.get_database", return_value=database):
            result = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )
            database.users.documents.clear()
            missing_creator = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )
            database.recipes.documents[0]["is_private"] = True
            private_recipe = await schema.execute(
                query,
                variable_values={"id": str(recipe_id)},
                context_value=SimpleNamespace(user=None),
            )

        self.assertIsNone(result.errors)
        self.assertEqual(result.data["recipeDetails"]["creator"], {
            "id": str(creator_id),
            "firstName": "Ava",
            "lastName": "Cook",
            "profileImage": "data:image/png;base64,example",
        })
        self.assertIsNone(missing_creator.errors)
        self.assertIsNone(missing_creator.data["recipeDetails"]["creator"])
        self.assertIsNone(private_recipe.errors)
        self.assertIsNone(private_recipe.data["recipeDetails"])


if __name__ == "__main__":
    unittest.main()
