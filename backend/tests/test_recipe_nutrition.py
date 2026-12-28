import asyncio
from io import BytesIO
import unittest
from types import SimpleNamespace
from urllib.error import HTTPError
from unittest.mock import call, patch

from app.recipes.nutrition import (
    NutritionLookupError,
    _calculate_recipe,
    _find_food,
    _food_match_score,
    _food_portion_grams,
    _food_search_name,
    _request_json,
)
from app.graphql.schema import schema


class RecipeNutritionTests(unittest.TestCase):
    def setUp(self) -> None:
        self.food = {
            "description": "Quinoa, cooked",
            "foodPortions": [
                {
                    "amount": 1,
                    "gramWeight": 185,
                    "measureUnit": {"name": "cup"},
                    "portionDescription": "1 cup",
                }
            ],
            "foodNutrients": [
                {"nutrient": {"id": 1008, "unitName": "KCAL"}, "amount": 120},
                {"nutrient": {"id": 1003, "unitName": "g"}, "amount": 4.4},
                {"nutrient": {"id": 1005, "unitName": "g"}, "amount": 21.3},
                {"nutrient": {"id": 1079, "unitName": "g"}, "amount": 2.8},
                {"nutrient": {"id": 1004, "unitName": "g"}, "amount": 1.9},
                {"nutrient": {"id": 1093, "unitName": "mg"}, "amount": 7},
            ],
        }

    def test_calculates_per_serving_from_food_portions_and_fdc_nutrients(self) -> None:
        with patch("app.recipes.nutrition._find_food", return_value=self.food):
            result = _calculate_recipe(
                [{"name": "quinoa", "amount": 1, "unit": "cup"}],
                servings=2,
                api_key="test-key",
            )

        self.assertEqual(result["calories_kcal"], 111)
        self.assertEqual(result["protein_g"], 4.1)
        self.assertEqual(result["carbohydrates_g"], 19.7)
        self.assertEqual(result["fiber_g"], 2.6)
        self.assertEqual(result["fat_g"], 1.8)
        self.assertEqual(result["sodium_mg"], 6.5)
        self.assertEqual(result["source"], "usda_food_data_central")

    def test_converts_milliliters_using_a_usda_cup_portion(self) -> None:
        self.assertEqual(_food_portion_grams(self.food, 240, "ml"), 185)
        self.assertAlmostEqual(
            _food_portion_grams(self.food, 1, "ml"),
            185 / 240,
        )

    def test_reads_fndds_portion_volume_when_amount_is_null(self) -> None:
        food = {
            "description": "Milk, whole",
            "foodPortions": [
                {
                    "amount": None,
                    "gramWeight": 244,
                    "portionDescription": "1 cup",
                    "measureUnit": {"name": "undetermined"},
                }
            ],
        }
        self.assertAlmostEqual(_food_portion_grams(food, 250, "ml"), 244 * 250 / 240)
        self.assertAlmostEqual(_food_portion_grams(food, 1, "tsp"), 244 / 48)

    def test_uses_known_liquid_density_when_usda_has_no_volume_portion(self) -> None:
        self.assertEqual(
            _food_portion_grams(
                {"description": "Water, tap", "foodPortions": []},
                250,
                "ml",
            ),
            250,
        )
        self.assertAlmostEqual(
            _food_portion_grams(
                {"description": "Oil, olive, salad or cooking", "foodPortions": []},
                1,
                "tbsp",
            ),
            13.8,
        )
        self.assertAlmostEqual(
            _food_portion_grams(
                {"description": "Milk, whole", "foodPortions": []},
                250,
                "ml",
            ),
            257.5,
        )

    def test_does_not_guess_density_for_unrecognized_food(self) -> None:
        with self.assertRaisesRegex(NutritionLookupError, "no matching serving size"):
            _food_portion_grams(
                {"description": "Tomato sauce", "foodPortions": []},
                1,
                "cup",
            )

    def test_selects_sensible_count_portion_instead_of_small_piece(self) -> None:
        carrot = {
            "description": "Carrots, raw",
            "foodPortions": [
                {
                    "amount": None,
                    "gramWeight": 60,
                    "portionDescription": "1 regular carrot",
                },
                {
                    "amount": None,
                    "gramWeight": 5,
                    "portionDescription": "1 piece/slice",
                },
            ],
        }
        potato = {
            "description": "Potato, NFS",
            "foodPortions": [
                {
                    "amount": None,
                    "gramWeight": 170,
                    "portionDescription": "1 potato, any size",
                },
                {
                    "amount": None,
                    "gramWeight": 60,
                    "portionDescription": "1 baby potato",
                },
            ],
        }
        self.assertEqual(_food_portion_grams(carrot, 1, None), 60)
        self.assertEqual(_food_portion_grams(potato, 1, None), 170)

    def test_generic_search_prefers_unprocessed_food_matches(self) -> None:
        self.assertGreater(
            _food_match_score("potato", "Potato, NFS"),
            _food_match_score("potato", "Potato patty"),
        )
        self.assertGreater(
            _food_match_score("tomato", "Tomatoes, raw"),
            _food_match_score("tomato", "Tomato powder"),
        )

    def test_generic_milk_query_prefers_milk_food_over_coconut_milk(self) -> None:
        self.assertGreater(
            _food_match_score("milk", "Milk, fluid, whole"),
            _food_match_score("milk", "Coconut milk"),
        )
        self.assertGreater(
            _food_match_score("milk", "Milk, NFS"),
            _food_match_score("milk", "Milk, human"),
        )

    def test_requires_an_amount_for_every_ingredient(self) -> None:
        with self.assertRaisesRegex(NutritionLookupError, "positive amount"):
            _calculate_recipe(
                [{"name": "quinoa", "amount": None, "unit": None}],
                servings=2,
                api_key="test-key",
            )

    def test_uses_medium_usda_portion_for_unitless_countable_ingredient(self) -> None:
        pepper = {
            "description": "Peppers, sweet, red, raw",
            "foodPortions": [
                {"amount": 1, "gramWeight": 164, "modifier": "large"},
                {"amount": 1, "gramWeight": 119, "modifier": "medium"},
                {"amount": 1, "gramWeight": 74, "modifier": "small"},
            ],
        }
        self.assertEqual(_food_portion_grams(pepper, 1, ""), 119)
        self.assertEqual(_food_portion_grams(pepper, 2, "whole"), 238)

    def test_normalizes_red_pepper_to_usda_sweet_red_pepper(self) -> None:
        results = {
            "foods": [
                {
                    "fdcId": 10,
                    "description": "Peppers, sweet, red, raw",
                }
            ]
        }
        food = {
            "fdcId": 10,
            "description": "Peppers, sweet, red, raw",
            "foodPortions": [],
            "foodNutrients": [],
        }
        _find_food.cache_clear()
        with patch(
            "app.recipes.nutrition._request_json",
            side_effect=[results, food],
        ) as request:
            _find_food("red pepper")

        self.assertEqual(
            request.call_args_list[0],
            call(
                "foods/search",
                [],
                json_body={
                    "query": "peppers sweet red raw",
                    "dataType": ["Foundation", "SR Legacy", "Survey (FNDDS)"],
                    "pageSize": 25,
                },
            ),
        )
        _find_food.cache_clear()

    def test_normalizes_generic_potato_to_raw_whole_potato(self) -> None:
        self.assertEqual(
            _food_search_name("potato"),
            "potato flesh skin raw",
        )

    def test_strips_ingredient_connectors_and_preparation_from_search_name(self) -> None:
        self.assertEqual(
            _food_search_name("of garlic, finely chopped"),
            "garlic",
        )
        self.assertEqual(
            _food_search_name("red pepper, diced"),
            "peppers sweet red raw",
        )
        self.assertEqual(
            _food_search_name("sun-dried tomatoes"),
            "sun-dried tomatoes",
        )
        self.assertEqual(
            _food_search_name(
                "yellow potatoes, peeled and chopped into 1-inch cubes"
            ),
            "potato flesh skin raw",
        )

    def test_http_errors_are_actionable_without_exposing_the_api_key(self) -> None:
        error = HTTPError(
            "https://api.nal.usda.gov/fdc/v1/foods/search?api_key=private-key",
            403,
            "Forbidden",
            None,
            None,
        )
        with patch("app.recipes.nutrition.urlopen", side_effect=error):
            with self.assertRaisesRegex(
                NutritionLookupError,
                "HTTP 403.*Check the API key",
            ) as raised:
                _request_json("foods/search", [("query", "milk")])

        self.assertNotIn("private-key", str(raised.exception))

    def test_http_400_includes_sanitized_usda_error_detail(self) -> None:
        error = HTTPError(
            "https://api.nal.usda.gov/fdc/v1/foods/search",
            400,
            "Bad Request",
            None,
            BytesIO(b'{"message":"Invalid request key private-key"}'),
        )
        with (
            patch("app.core.config.settings.usda_fdc_api_key", "private-key"),
            patch("app.recipes.nutrition.urlopen", side_effect=error),
        ):
            with self.assertRaisesRegex(
                NutritionLookupError,
                r"HTTP 400.*Invalid request key \[redacted\]",
            ) as raised:
                _request_json("foods/search", [("query", "milk")])

        self.assertNotIn("private-key", str(raised.exception))

    def test_does_not_report_missing_food_nutrients_as_zero(self) -> None:
        food = {
            **self.food,
            "foodNutrients": [
                item
                for item in self.food["foodNutrients"]
                if item["nutrient"]["id"] != 1079
            ],
        }
        with patch("app.recipes.nutrition._find_food", return_value=food):
            result = _calculate_recipe(
                [{"name": "quinoa", "amount": 100, "unit": "g"}],
                servings=1,
                api_key="test-key",
            )

        self.assertIsNone(result["fiber_g"])
        self.assertEqual(result["protein_g"], 4.4)

    def test_selects_relevant_food_instead_of_the_first_search_result(self) -> None:
        search_results = {
            "foods": [
                {
                    "fdcId": 1,
                    "description": "Candies, milk chocolate, with almonds",
                },
                {
                    "fdcId": 2,
                    "description": "Milk, almond, unsweetened",
                },
            ]
        }
        almond_milk = {
            "fdcId": 2,
            "description": "Milk, almond, unsweetened",
            "foodPortions": [],
            "foodNutrients": [],
        }
        _find_food.cache_clear()
        with patch(
            "app.recipes.nutrition._request_json",
            side_effect=[search_results, almond_milk],
        ) as request:
            food = _find_food("almond milk")

        self.assertEqual(food["fdcId"], 2)
        self.assertEqual(
            request.call_args_list[0],
            call(
                "foods/search",
                [],
                json_body={
                    "query": "almond milk",
                    "dataType": ["Foundation", "SR Legacy", "Survey (FNDDS)"],
                    "pageSize": 25,
                },
            ),
        )
        self.assertEqual(
            request.call_args_list[1],
            call("food/2", []),
        )
        _find_food.cache_clear()

    def test_graphql_query_returns_usda_sourced_nutrition_for_signed_in_user(
        self,
    ) -> None:
        with (
            patch("app.core.config.settings.usda_fdc_api_key", "test-key"),
            patch("app.recipes.nutrition._find_food", return_value=self.food),
        ):
            result = self._run_graphql_query()

        self.assertIsNone(result.errors)
        self.assertEqual(
            result.data["estimateRecipeNutrition"]["source"],
            "usda_food_data_central",
        )
        self.assertEqual(
            result.data["estimateRecipeNutrition"]["caloriesKcal"],
            111,
        )

    def _run_graphql_query(self):
        return asyncio.run(
            schema.execute(
                """
                query EstimateNutrition {
                  estimateRecipeNutrition(
                    ingredients: [{name: "quinoa", amount: 1, unit: "cup"}]
                    servings: 2
                  ) {
                    caloriesKcal
                    source
                  }
                }
                """,
                context_value=SimpleNamespace(user={"sub": "user-id"}),
            )
        )


if __name__ == "__main__":
    unittest.main()
