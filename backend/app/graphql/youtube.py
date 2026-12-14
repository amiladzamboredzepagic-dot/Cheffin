import strawberry
from graphql import GraphQLError

from app.graphql.auth import require_auth
from app.recipes.youtube_import import (
    RecipeImportError,
    extract_youtube_recipe,
)


@strawberry.type
class YoutubeRecipeDraft:
    title: str
    description: str
    source_url: str
    image_url: str
    ingredients: list[str]
    instructions: list[str]
    prep_time_minutes: int | None
    servings: int | None
    calories: int | None
    meal_type: str
    dietary_preferences: list[str]
    cuisine: str | None
    difficulty: str | None
    tags: list[str]


@strawberry.type
class YoutubeMutation:
    @strawberry.mutation
    async def extract_youtube_recipe(
        self, info: strawberry.Info, url: str
    ) -> YoutubeRecipeDraft:
        require_auth(info)
        try:
            video_id, draft = await extract_youtube_recipe(url)
        except RecipeImportError as error:
            raise GraphQLError(
                str(error),
                extensions={"code": "RECIPE_IMPORT_FAILED"},
            ) from error

        return YoutubeRecipeDraft(
            title=draft.title,
            description=draft.description,
            source_url=f"https://www.youtube.com/watch?v={video_id}",
            image_url=f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
            ingredients=draft.ingredients,
            instructions=draft.instructions,
            prep_time_minutes=draft.prep_time_minutes,
            servings=draft.servings,
            calories=draft.calories,
            meal_type=draft.meal_type,
            dietary_preferences=draft.dietary_preferences,
            cuisine=draft.cuisine,
            difficulty=draft.difficulty,
            tags=draft.tags,
        )
