from typing import Any

MEAL_PLAN_PREFERENCE_OPTIONS = {
    "breakfast_style": ("sweet", "savory"),
    "lunch_preference": ("chicken", "beef", "fish", "vegetarian"),
    "dinner_preference": ("chicken", "beef", "fish", "vegetarian"),
    "dietary_pattern": ("omnivore", "vegetarian", "vegan", "pescatarian"),
}
MEAL_PLAN_ALLERGY_OPTIONS = (
    "milk",
    "eggs",
    "fish",
    "shellfish",
    "peanut",
    "tree_nuts",
    "wheat_gluten",
    "soy",
    "sesame",
)

_PREFERENCE_TRANSLATIONS = {
    "en": {
        "title": "Meal preferences (optional)",
        "dialog_description": (
            "Choose optional preferences before generating suggestions from "
            "your own and saved recipes."
        ),
        "description": (
            "Preferences guide suggestions; selected allergies exclude recipes "
            "based on listed ingredients. Results depend on your own and saved recipes."
        ),
        "breakfast_label": "Breakfast style",
        "lunch_label": "Lunch preference",
        "dinner_label": "Dinner preference",
        "allergies_label": "Allergies to exclude",
        "allergies_none_label": "No allergies selected",
        "allergy_safety_note": (
            "AI suggestions are not guaranteed allergen-safe. Recipe information "
            "may be incomplete, and cross-contact is not assessed; always verify ingredients."
        ),
        "dietary_pattern_label": "Dietary pattern",
        "none_label": "No preference",
        "meal_options": {
            "sweet": "Sweet",
            "savory": "Savory",
            "chicken": "Chicken",
            "beef": "Beef",
            "fish": "Fish",
            "vegetarian": "Vegetarian",
        },
        "allergy_options": {
            "milk": "Milk/Dairy",
            "eggs": "Eggs",
            "fish": "Fish",
            "shellfish": "Shellfish",
            "peanut": "Peanuts",
            "tree_nuts": "Tree nuts",
            "wheat_gluten": "Wheat/Gluten",
            "soy": "Soy",
            "sesame": "Sesame",
        },
        "dietary_options": {
            "omnivore": "Omnivore",
            "vegetarian": "Vegetarian",
            "vegan": "Vegan",
            "pescatarian": "Pescatarian",
        },
    },
    "bs": {
        "title": "Preference za obroke (opcionalno)",
        "dialog_description": (
            "Odaberite opcionalne preference prije generisanja prijedloga "
            "iz vaših i sačuvanih recepata."
        ),
        "description": (
            "Preference usmjeravaju prijedloge; odabrani alergeni isključuju "
            "recepte prema navedenim sastojcima. Prijedlozi zavise od vaših i "
            "sačuvanih recepata."
        ),
        "breakfast_label": "Vrsta doručka",
        "lunch_label": "Preference za ručak",
        "dinner_label": "Preference za večeru",
        "allergies_label": "Alergeni za izbjegavanje",
        "allergies_none_label": "Nijedan alergen nije odabran",
        "allergy_safety_note": (
            "AI prijedlozi ne garantuju sigurnost za alergije. Podaci o receptu "
            "mogu biti nepotpuni, a unakrsni kontakt nije provjeren; uvijek "
            "provjerite sastojke."
        ),
        "dietary_pattern_label": "Način ishrane",
        "none_label": "Bez preference",
        "meal_options": {
            "sweet": "Slatko",
            "savory": "Slano",
            "chicken": "Piletina",
            "beef": "Govedina",
            "fish": "Riba",
            "vegetarian": "Vegetarijansko",
        },
        "allergy_options": {
            "milk": "Mlijeko/mliječni proizvodi",
            "eggs": "Jaja",
            "fish": "Riba",
            "shellfish": "Školjke i rakovi",
            "peanut": "Kikiriki",
            "tree_nuts": "Orašasti plodovi",
            "wheat_gluten": "Pšenica/gluten",
            "soy": "Soja",
            "sesame": "Susam",
        },
        "dietary_options": {
            "omnivore": "Svejed",
            "vegetarian": "Vegetarijanski",
            "vegan": "Veganski",
            "pescatarian": "Pesketarijanski",
        },
    },
    "de": {
        "title": "Essensvorlieben (optional)",
        "dialog_description": (
            "Wähle optionale Vorlieben, bevor Vorschläge aus deinen eigenen "
            "und gespeicherten Rezepten erstellt werden."
        ),
        "description": (
            "Vorlieben steuern die Vorschläge; ausgewählte Allergene schließen "
            "Rezepte anhand der angegebenen Zutaten aus. Die Vorschläge hängen "
            "von deinen eigenen und gespeicherten Rezepten ab."
        ),
        "breakfast_label": "Frühstücksstil",
        "lunch_label": "Vorliebe fürs Mittagessen",
        "dinner_label": "Vorliebe fürs Abendessen",
        "allergies_label": "Zu vermeidende Allergene",
        "allergies_none_label": "Keine Allergien ausgewählt",
        "allergy_safety_note": (
            "KI-Vorschläge garantieren keine Allergenfreiheit. Rezeptangaben "
            "können unvollständig sein; Kreuzkontamination wird nicht "
            "berücksichtigt. Prüfe immer die Zutaten."
        ),
        "dietary_pattern_label": "Ernährungsweise",
        "none_label": "Keine Präferenz",
        "meal_options": {
            "sweet": "Süß",
            "savory": "Herzhaft",
            "chicken": "Hähnchen",
            "beef": "Rind",
            "fish": "Fisch",
            "vegetarian": "Vegetarisch",
        },
        "allergy_options": {
            "milk": "Milch/Milchprodukte",
            "eggs": "Eier",
            "fish": "Fisch",
            "shellfish": "Schalentiere",
            "peanut": "Erdnüsse",
            "tree_nuts": "Schalenfrüchte",
            "wheat_gluten": "Weizen/Gluten",
            "soy": "Soja",
            "sesame": "Sesam",
        },
        "dietary_options": {
            "omnivore": "Mischkost",
            "vegetarian": "Vegetarisch",
            "vegan": "Vegan",
            "pescatarian": "Pescetarisch",
        },
    },
}


def get_ai_meal_plan_preference_data(language: str) -> dict[str, Any]:
    language_code = language.casefold().split("-", maxsplit=1)[0]
    translations = _PREFERENCE_TRANSLATIONS.get(
        language_code,
        _PREFERENCE_TRANSLATIONS["en"],
    )

    def options(values: tuple[str, ...], labels: dict[str, str]) -> list[dict[str, str]]:
        return [{"value": value, "label": labels[value]} for value in values]

    return {
        "title": translations["title"],
        "dialog_description": translations["dialog_description"],
        "description": translations["description"],
        "breakfast_label": translations["breakfast_label"],
        "lunch_label": translations["lunch_label"],
        "dinner_label": translations["dinner_label"],
        "allergies_label": translations["allergies_label"],
        "allergies_none_label": translations["allergies_none_label"],
        "allergy_safety_note": translations["allergy_safety_note"],
        "dietary_pattern_label": translations["dietary_pattern_label"],
        "none_label": translations["none_label"],
        "breakfast_styles": options(
            MEAL_PLAN_PREFERENCE_OPTIONS["breakfast_style"],
            translations["meal_options"],
        ),
        "protein_preferences": options(
            MEAL_PLAN_PREFERENCE_OPTIONS["lunch_preference"],
            translations["meal_options"],
        ),
        "allergies": options(
            MEAL_PLAN_ALLERGY_OPTIONS,
            translations["allergy_options"],
        ),
        "dietary_patterns": options(
            MEAL_PLAN_PREFERENCE_OPTIONS["dietary_pattern"],
            translations["dietary_options"],
        ),
    }
