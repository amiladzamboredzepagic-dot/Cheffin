import strawberry

from app.graphql.admin import AdminQuery
from app.graphql.social import SocialMutation, SocialQuery
from app.graphql.youtube import YoutubeMutation
from app.meal_planner.schema import MealPlannerMutation, MealPlannerQuery
from app.recipes.schema import Mutation as RecipeMutation
from app.recipes.schema import Query as RecipeQuery


@strawberry.type
class Query(RecipeQuery, MealPlannerQuery, AdminQuery, SocialQuery):
    pass


@strawberry.type
class Mutation(RecipeMutation, MealPlannerMutation, SocialMutation, YoutubeMutation):
    pass


schema = strawberry.Schema(query=Query, mutation=Mutation)
