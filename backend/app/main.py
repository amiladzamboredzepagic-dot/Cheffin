from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from strawberry.fastapi import GraphQLRouter
from app.api.auth_routes import router as auth_router
from app.db.database import database
from app.graphql.context import GraphQLContext
from app.graphql.schema import schema


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await database["users"].create_index("email", unique=True)
    await database["users"].create_index(
        "email_verification_token_hash",
        unique=True,
        sparse=True,
    )
    await database["users"].create_index("google_sub", unique=True, sparse=True)
    await database["recipes"].create_index([("owner_id", 1), ("created_at", -1)])
    await database["recipes"].create_index([("is_private", 1), ("created_at", -1)])
    await database["meal_plan_entries"].create_index(
        [("owner_id", 1), ("date", 1), ("meal", 1)],
        unique=True,
    )
    await database["saved_recipes"].create_index(
        [("owner_id", 1), ("recipe_id", 1)],
        unique=True,
    )
    await database["saved_recipes"].create_index(
        [("owner_id", 1), ("collection_id", 1), ("saved_at", -1)]
    )
    await database["user_follows"].create_index(
        [("follower_id", 1), ("followed_id", 1)],
        unique=True,
    )
    await database["user_follows"].create_index(
        [("followed_id", 1), ("created_at", -1)]
    )
    await database["user_follows"].create_index(
        [("follower_id", 1), ("created_at", -1)]
    )
    await database["recipe_likes"].create_index(
        [("owner_id", 1), ("recipe_id", 1)],
        unique=True,
    )
    await database["collections"].create_index(
        [("owner_id", 1), ("normalized_name", 1)],
        unique=True,
        partialFilterExpression={"normalized_name": {"$type": "string"}},
    )
    await database["dietary_preferences"].create_index(
        [("owner_id", 1), ("normalized_name", 1)],
        unique=True,
    )
    await database["cuisines"].create_index(
        [("owner_id", 1), ("normalized_name", 1)],
        unique=True,
    )
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

async def get_context(request: Request = None):
    return GraphQLContext(request=request)

graphql_app = GraphQLRouter(schema, context_getter=get_context)
app.include_router(graphql_app, prefix="/graphql")
app.include_router(auth_router)