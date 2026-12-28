import asyncio
from functools import lru_cache
import json
import math
import re
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from graphql import GraphQLError

from app.core.config import settings

FDC_BASE_URL = "https://api.nal.usda.gov/fdc/v1"
MAX_INGREDIENTS_PER_LOOKUP = 30
FOOD_SEARCH_ALIASES = {
    "potato": "potato flesh skin raw",
    "potatoes": "potato flesh skin raw",
    "red bell pepper": "peppers sweet red raw",
    "red bell peppers": "peppers sweet red raw",
    "red pepper": "peppers sweet red raw",
    "red peppers": "peppers sweet red raw",
    "yellow potato": "potato flesh skin raw",
    "yellow potatoes": "potato flesh skin raw",
}
FOOD_FORM_QUALIFIERS = {
    "baked",
    "bread",
    "candy",
    "canned",
    "chips",
    "cooked",
    "dehydrated",
    "dessert",
    "dried",
    "drink",
    "flour",
    "fried",
    "frozen",
    "gnocchi",
    "juice",
    "mashed",
    "pancake",
    "patty",
    "pickled",
    "pie",
    "powder",
    "puree",
    "roasted",
    "salad",
    "sauce",
    "shake",
    "soup",
    "stewed",
    "stuffed",
    "tots",
}
PREPARATION_TERMS = {
    "and",
    "chopped",
    "coarsely",
    "crushed",
    "cubed",
    "diced",
    "finely",
    "grated",
    "halved",
    "julienned",
    "minced",
    "peeled",
    "quartered",
    "roughly",
    "shredded",
    "sliced",
    "thinly",
    "trimmed",
}
NUTRIENT_IDS = {
    "calories_kcal": 1008,
    "protein_g": 1003,
    "carbohydrates_g": 1005,
    "fiber_g": 1079,
    "fat_g": 1004,
    "sodium_mg": 1093,
}
MASS_UNIT_FACTORS = {
    "g": 1.0,
    "gr": 1.0,
    "gram": 1.0,
    "grams": 1.0,
    "kg": 1000.0,
    "kilogram": 1000.0,
    "kilograms": 1000.0,
    "mg": 0.001,
    "oz": 28.3495,
    "ounce": 28.3495,
    "ounces": 28.3495,
    "lb": 453.592,
    "lbs": 453.592,
    "pound": 453.592,
    "pounds": 453.592,
}
VOLUME_UNIT_MILLILITERS = {
    "milliliter": 1.0,
    "liter": 1000.0,
    "cup": 240.0,
    "tablespoon": 15.0,
    "teaspoon": 5.0,
    "fluid ounce": 29.5735,
}
UNIT_ALIASES = {
    "ml": "milliliter",
    "milliliters": "milliliter",
    "millilitres": "milliliter",
    "l": "liter",
    "liters": "liter",
    "litres": "liter",
    "fl oz": "fluid ounce",
    "fluid ounces": "fluid ounce",
    "tbsp": "tablespoon",
    "tablespoons": "tablespoon",
    "el": "tablespoon",
    "esslöffel": "tablespoon",
    "kašika": "tablespoon",
    "kašike": "tablespoon",
    "tsp": "teaspoon",
    "teaspoons": "teaspoon",
    "tl": "teaspoon",
    "teelöffel": "teaspoon",
    "kašičica": "teaspoon",
    "kašičice": "teaspoon",
    "cups": "cup",
    "tasse": "cup",
    "tassen": "cup",
    "šolja": "cup",
    "šolje": "cup",
    "šoljica": "cup",
    "pieces": "piece",
    "komad": "piece",
    "komada": "piece",
    "cloves": "clove",
    "češanj": "clove",
    "češnjevi": "clove",
    "slices": "slice",
    "kriška": "slice",
    "kriške": "slice",
    "ea": "each",
    "item": "each",
    "items": "each",
    "units": "unit",
}
COUNT_UNITS = {"each", "piece", "unit", "whole"}


class NutritionLookupError(Exception):
    pass


def _request_json(
    path: str,
    params: list[tuple[str, str]],
    json_body: dict[str, Any] | None = None,
) -> Any:
    query = urlencode([*params, ("api_key", settings.usda_fdc_api_key or "")])
    request_url = f"{FDC_BASE_URL}/{path}?{query}"
    request_data = (
        json.dumps(json_body).encode("utf-8") if json_body is not None else None
    )
    request = Request(
        request_url,
        data=request_data,
        headers={"Content-Type": "application/json"} if request_data else {},
        method="POST" if request_data else "GET",
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.loads(response.read())
    except HTTPError as error:
        if error.code == 403:
            message = (
                "USDA denied the request (HTTP 403). Check the API key and "
                "USDA access limits."
            )
        elif error.code == 429:
            message = (
                "USDA rate limit reached (HTTP 429). Wait briefly and try again."
            )
        else:
            message = f"USDA rejected the request (HTTP {error.code})."
            if error.code == 400:
                try:
                    payload = json.loads(error.read(4096))
                except (json.JSONDecodeError, UnicodeDecodeError):
                    payload = None
                if isinstance(payload, dict):
                    detail = next(
                        (
                            payload.get(field)
                            for field in ("message", "error", "detail")
                            if isinstance(payload.get(field), str)
                        ),
                        None,
                    )
                    if detail:
                        api_key = settings.usda_fdc_api_key
                        if api_key:
                            detail = detail.replace(api_key, "[redacted]")
                        detail = re.sub(
                            r"(?i)(api[_-]?key\s*[=:]\s*)[^&\s,;\"']+",
                            r"\1[redacted]",
                            detail,
                        )
                        message += f" USDA response: {' '.join(detail.split())[:300]}"
        raise NutritionLookupError(message) from error
    except URLError as error:
        reason = error.reason
        if isinstance(reason, TimeoutError):
            message = "The connection to USDA timed out. Please try again."
        else:
            message = (
                "Could not connect to USDA FoodData Central. Check the "
                "backend's internet connection and try again."
            )
        raise NutritionLookupError(message) from error
    except TimeoutError as error:
        raise NutritionLookupError(
            "The connection to USDA timed out. Please try again."
        ) from error
    except json.JSONDecodeError as error:
        raise NutritionLookupError(
            "USDA FoodData Central returned an invalid response."
        ) from error


def _food_match_score(ingredient_name: str, description: str) -> float:
    def tokens(value: str) -> list[str]:
        return [
            token[:-3] + "y"
            if token.endswith("ies") and len(token) > 4
            else token[:-2]
            if token.endswith("oes") and len(token) > 4
            else token[:-1]
            if token.endswith("s") and len(token) > 3
            else token
            for token in re.findall(r"[a-z0-9]+", value.casefold())
        ]

    query_words = tokens(ingredient_name)
    description_words = tokens(description)
    if not query_words or not description_words:
        return 0
    query_tokens = set(query_words)
    description_tokens = set(description_words)
    matched_tokens = len(query_tokens & description_tokens)
    coverage = matched_tokens / len(query_tokens)
    precision = matched_tokens / len(description_tokens)
    starts_with_query = description_words[0] == query_words[0]
    score = coverage + 0.25 * precision + (0.5 if starts_with_query else 0)
    score -= 0.5 * len(
        (description_tokens - query_tokens) & FOOD_FORM_QUALIFIERS
    )
    if query_tokens == {"milk"} and {"human", "malted"} & description_tokens:
        score -= 0.75
    return score


def _food_search_name(ingredient_name: str) -> str:
    searchable_name = re.sub(
        r"^\s*(?:of|the)\s+",
        "",
        ingredient_name.strip(),
        flags=re.IGNORECASE,
    )
    name_parts = [part.strip() for part in searchable_name.split(",") if part.strip()]
    while len(name_parts) > 1:
        first_trailing_word = re.match(
            r"[a-z0-9]+",
            name_parts[-1].casefold(),
        )
        if (
            first_trailing_word is None
            or first_trailing_word.group() not in PREPARATION_TERMS - {"and"}
        ):
            break
        name_parts.pop()
    searchable_name = " ".join(", ".join(name_parts).split())
    words = searchable_name.split()
    while words and words[0].casefold() in PREPARATION_TERMS:
        words.pop(0)
    searchable_name = " ".join(words)
    normalized = " ".join(re.findall(r"[a-z0-9]+", searchable_name.casefold()))
    return FOOD_SEARCH_ALIASES.get(normalized, searchable_name)


@lru_cache(maxsize=512)
def _find_food(ingredient_name: str) -> dict[str, Any]:
    search_name = _food_search_name(ingredient_name)
    result = _request_json(
        "foods/search",
        [],
        json_body={
            "query": search_name,
            "dataType": ["Foundation", "SR Legacy", "Survey (FNDDS)"],
            "pageSize": 25,
        },
    )
    foods = result.get("foods") if isinstance(result, dict) else None
    if not isinstance(foods, list) or not foods:
        raise NutritionLookupError(
            f"No USDA food match was found for “{ingredient_name}”."
        )

    matches = [
        (food, _food_match_score(search_name, food["description"]))
        for food in foods
        if isinstance(food, dict)
        and isinstance(food.get("fdcId"), int)
        and isinstance(food.get("description"), str)
    ]
    if not matches:
        raise NutritionLookupError(
            f"No USDA food match was found for “{ingredient_name}”."
        )
    best_match, score = max(matches, key=lambda match: match[1])
    if score < 0.5:
        raise NutritionLookupError(
            f"No relevant USDA food match was found for “{ingredient_name}”."
        )

    food_id = best_match["fdcId"]
    food = _request_json(f"food/{food_id}", [])
    if not isinstance(food, dict):
        raise NutritionLookupError(
            f"USDA returned invalid nutrition data for “{ingredient_name}”."
        )
    return food


def _unit_key(value: str) -> str:
    normalized = " ".join(value.casefold().strip().split())
    return UNIT_ALIASES.get(normalized, normalized)


def _portion_volume_unit(candidates: list[str | None]) -> str | None:
    volume_aliases = {
        **{
            unit: unit
            for unit in VOLUME_UNIT_MILLILITERS
        },
        **{
            alias: canonical
            for alias, canonical in UNIT_ALIASES.items()
            if canonical in VOLUME_UNIT_MILLILITERS
        },
    }
    for candidate in candidates:
        if not isinstance(candidate, str):
            continue
        normalized = _unit_key(candidate)
        if normalized in VOLUME_UNIT_MILLILITERS:
            return normalized
        for alias, canonical in volume_aliases.items():
            if re.search(
                rf"(?<![a-z]){re.escape(alias)}(?![a-z])",
                candidate.casefold(),
            ):
                return canonical
    return None


def _portion_amount(portion: dict[str, Any]) -> float | None:
    amount = portion.get("amount")
    if isinstance(amount, (int, float)) and math.isfinite(amount) and amount > 0:
        return float(amount)
    description = portion.get("portionDescription")
    if isinstance(description, str):
        match = re.match(r"\s*(\d+(?:\.\d+)?)\s+", description)
        if match:
            return float(match.group(1))
    return None


def _fallback_density_g_per_ml(food: dict[str, Any]) -> float | None:
    description = food.get("description")
    if not isinstance(description, str):
        return None
    normalized = description.casefold()
    if re.search(r"\b(water|broth|stock)\b", normalized) and not re.search(
        r"\b(concentrate|powder|dry)\b",
        normalized,
    ):
        return 1.0
    if normalized.startswith(
        (
            "oil,",
            "olive oil",
            "vegetable oil",
            "canola oil",
            "sunflower oil",
            "corn oil",
            "soybean oil",
            "safflower oil",
            "sesame oil",
        )
    ):
        return 0.92
    if re.search(r"\bmilk\b", normalized) and not re.search(
        r"\b(almond|coconut|human|malted|oat|powder|rice|shake|soy|chocolate|"
        r"condensed|evaporated|dry)\b",
        normalized,
    ):
        return 1.03
    return None


def _count_portion_grams(
    food: dict[str, Any], amount: float, unit_key: str | None
) -> float | None:
    ranked_portions: list[tuple[int, float, float]] = []
    preferred_terms = (
        (
            "whole",
            "medium",
            "any size",
            "regular",
            "each",
            "unit",
            "piece",
            "large",
            "small",
        )
        if unit_key == "whole"
        else (
            "medium",
            "whole",
            "any size",
            "regular",
            "each",
            "unit",
            "piece",
            "large",
            "small",
        )
    )
    for portion in food.get("foodPortions", []):
        if not isinstance(portion, dict):
            continue
        gram_weight = portion.get("gramWeight")
        portion_amount = _portion_amount(portion)
        if (
            not isinstance(gram_weight, (int, float))
            or not math.isfinite(gram_weight)
            or gram_weight <= 0
            or portion_amount is None
        ):
            continue
        measure = portion.get("measureUnit")
        candidates = [
            portion.get("portionDescription"),
            portion.get("modifier"),
            measure.get("name") if isinstance(measure, dict) else None,
        ]
        if _portion_volume_unit(candidates) is not None:
            continue
        label = " ".join(
            candidate.casefold()
            for candidate in candidates
            if isinstance(candidate, str)
        )
        if "quantity not specified" in label or "guideline amount" in label:
            continue
        priority = next(
            (
                index
                for index, term in enumerate(preferred_terms)
                if re.search(rf"(?<![a-z]){term}(?![a-z])", label)
            ),
            len(preferred_terms),
        )
        ranked_portions.append((priority, float(gram_weight), portion_amount))

    if not ranked_portions:
        return None
    _, gram_weight, portion_amount = min(ranked_portions, key=lambda item: item[0])
    return amount * gram_weight / portion_amount


def _food_portion_grams(
    food: dict[str, Any], amount: float, unit: str | None
) -> float:
    unit_key = _unit_key(unit) if unit else None
    if unit_key in MASS_UNIT_FACTORS:
        return amount * MASS_UNIT_FACTORS[unit_key]
    if unit_key is None or unit_key in COUNT_UNITS:
        count_grams = _count_portion_grams(food, amount, unit_key)
        if count_grams is not None:
            return count_grams
        raise NutritionLookupError(
            f"USDA has no default count serving for "
            f"“{food.get('description', 'this ingredient')}”. "
            "Enter a unit such as grams."
        )
    input_volume_ml = VOLUME_UNIT_MILLILITERS.get(unit_key)

    for portion in food.get("foodPortions", []):
        if not isinstance(portion, dict):
            continue
        gram_weight = portion.get("gramWeight")
        if not isinstance(gram_weight, (int, float)) or gram_weight <= 0:
            continue
        measure = portion.get("measureUnit")
        candidates = [
            portion.get("portionDescription"),
            portion.get("modifier"),
            measure.get("name") if isinstance(measure, dict) else None,
        ]
        portion_amount = _portion_amount(portion)
        if portion_amount is None:
            continue
        if any(
            isinstance(candidate, str) and unit_key in _unit_key(candidate)
            for candidate in candidates
        ):
            return amount * float(gram_weight) / portion_amount

        if input_volume_ml is not None:
            portion_volume_unit = _portion_volume_unit(candidates)
            if portion_volume_unit is not None:
                portion_volume_ml = (
                    VOLUME_UNIT_MILLILITERS[portion_volume_unit] * portion_amount
                )
                if portion_volume_ml > 0:
                    return (
                        amount
                        * input_volume_ml
                        * float(gram_weight)
                        / portion_volume_ml
                    )

    if input_volume_ml is not None:
        density = _fallback_density_g_per_ml(food)
        if density is not None:
            return amount * input_volume_ml * density

    raise NutritionLookupError(
        f"USDA has no matching serving size for unit “{unit}” "
        f"for “{food.get('description', 'this ingredient')}”."
    )


def _nutrient_amount(food: dict[str, Any], nutrient_id: int) -> float | None:
    for item in food.get("foodNutrients", []):
        if not isinstance(item, dict):
            continue
        nutrient = item.get("nutrient")
        resolved_id = (
            nutrient.get("id")
            if isinstance(nutrient, dict)
            else item.get("nutrientId")
        )
        if resolved_id != nutrient_id:
            continue
        amount = item.get("amount", item.get("value"))
        if isinstance(amount, (int, float)) and math.isfinite(amount):
            if nutrient_id == NUTRIENT_IDS["calories_kcal"]:
                unit = (
                    nutrient.get("unitName", "")
                    if isinstance(nutrient, dict)
                    else item.get("unitName", "")
                )
                if str(unit).casefold() not in ("kcal", "kcalories"):
                    continue
            return float(amount)
    return None


def _calculate_recipe(
    ingredients: list[dict[str, Any]], servings: int, api_key: str
) -> dict[str, float | str | None]:
    if not api_key:
        raise NutritionLookupError(
            "Nutrition lookup is unavailable. Configure USDA_FDC_API_KEY."
        )
    if not ingredients or len(ingredients) > MAX_INGREDIENTS_PER_LOOKUP:
        raise NutritionLookupError(
            f"Add between 1 and {MAX_INGREDIENTS_PER_LOOKUP} ingredients."
        )
    if servings <= 0:
        raise NutritionLookupError("Servings must be greater than zero.")

    totals = {field: 0.0 for field in NUTRIENT_IDS}
    complete = {field: True for field in NUTRIENT_IDS}
    for ingredient in ingredients:
        name = ingredient.get("name")
        amount = ingredient.get("amount")
        unit = ingredient.get("unit")
        if (
            not isinstance(name, str)
            or not name.strip()
            or not isinstance(amount, (int, float))
            or not math.isfinite(amount)
            or amount <= 0
            or (unit is not None and not isinstance(unit, str))
        ):
            raise NutritionLookupError(
                "Enter a positive amount for every ingredient to calculate "
                "nutrition."
            )

        food = _find_food(name.strip())
        grams = _food_portion_grams(
            food,
            float(amount),
            unit.strip() if isinstance(unit, str) else None,
        )
        for field, nutrient_id in NUTRIENT_IDS.items():
            per_100g = _nutrient_amount(food, nutrient_id)
            if per_100g is not None:
                totals[field] += per_100g * grams / 100
            else:
                complete[field] = False

    return {
        **{
            field: round(total / servings, 1) if complete[field] else None
            for field, total in totals.items()
        },
        "source": "usda_food_data_central",
    }


async def estimate_recipe_nutrition(
    ingredients: list[dict[str, Any]], servings: int
) -> dict[str, float | str | None]:
    try:
        return await asyncio.to_thread(
            _calculate_recipe,
            ingredients,
            servings,
            settings.usda_fdc_api_key or "",
        )
    except NutritionLookupError as error:
        raise GraphQLError(str(error)) from error
