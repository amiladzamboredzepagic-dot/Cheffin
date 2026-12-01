import unittest
from base64 import b64encode
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId
from fastapi import HTTPException
from pydantic import ValidationError
from starlette.responses import Response

from app.api.auth_routes import (
    ProfileNameUpdate,
    create_auth_response,
    refresh_token,
    update_profile_names,
)
from app.core.roles import ROLE_ADMIN, ROLE_CHEF


class FakeUsersCollection:
    def __init__(self, user: dict) -> None:
        self.user = user

    async def find_one(self, query: dict) -> dict | None:
        return self.user if self.user["_id"] == query["_id"] else None

    async def update_one(self, query: dict, update: dict) -> SimpleNamespace:
        if self.user["_id"] == query["_id"]:
            self.user.update(update["$set"])
            return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)


class AuthRoleResponseTests(unittest.IsolatedAsyncioTestCase):
    def test_missing_role_defaults_to_chef(self) -> None:
        user = {
            "_id": ObjectId(),
            "first_name": "Ava",
            "last_name": "Cook",
        }
        request = SimpleNamespace(url=SimpleNamespace(scheme="https"))

        with (
            patch("app.api.auth_routes.create_access_token", return_value="access"),
            patch("app.api.auth_routes.create_refresh_token", return_value="refresh"),
        ):
            result = create_auth_response(user, request, Response())

        self.assertEqual(result["role"], ROLE_CHEF)

    def test_login_response_includes_account_role(self) -> None:
        user = {
            "_id": ObjectId(),
            "first_name": "Ava",
            "last_name": "Cook",
            "role": ROLE_ADMIN,
        }
        request = SimpleNamespace(url=SimpleNamespace(scheme="https"))

        with (
            patch("app.api.auth_routes.create_access_token", return_value="access"),
            patch("app.api.auth_routes.create_refresh_token", return_value="refresh"),
        ):
            result = create_auth_response(user, request, Response())

        self.assertEqual(result["role"], ROLE_ADMIN)
        self.assertEqual(result["user_id"], str(user["_id"]))

    async def test_refresh_returns_current_database_role(self) -> None:
        user_id = ObjectId()
        database_user = {
            "_id": user_id,
            "first_name": "Ava",
            "last_name": "Cook",
            "role": ROLE_ADMIN,
        }
        database = {"users": FakeUsersCollection(database_user)}
        request = SimpleNamespace(cookies={"refresh_token": "refresh"})

        with (
            patch(
                "app.api.auth_routes.decode_refresh_token",
                return_value={"sub": str(user_id), "role": ROLE_CHEF},
            ),
            patch(
                "app.api.auth_routes.create_access_token",
                return_value="new-access",
            ) as create_access_token,
        ):
            result = await refresh_token(request, database)

        self.assertEqual(result["role"], ROLE_ADMIN)
        self.assertEqual(result["user_id"], str(user_id))
        self.assertEqual(result["first_name"], "Ava")
        self.assertEqual(
            create_access_token.call_args.args[0]["role"],
            ROLE_ADMIN,
        )

    async def test_profile_name_update_persists_names_and_refreshes_token(self) -> None:
        user_id = ObjectId()
        user = {
            "_id": user_id,
            "first_name": "Ava",
            "last_name": "Cook",
            "role": ROLE_ADMIN,
        }
        database = {"users": FakeUsersCollection(user)}
        names = ProfileNameUpdate(first_name="  Maya ", last_name=" Green  ")

        with (
            patch(
                "app.api.auth_routes.decode_access_token",
                return_value={"sub": str(user_id), "role": ROLE_ADMIN},
            ),
            patch(
                "app.api.auth_routes.create_access_token",
                return_value="updated-access",
            ) as create_access_token,
        ):
            result = await update_profile_names(
                names,
                "Bearer access",
                database,
            )

        self.assertEqual(user["first_name"], "Maya")
        self.assertEqual(user["last_name"], "Green")
        self.assertEqual(result["access_token"], "updated-access")
        self.assertEqual(result["user_id"], str(user_id))
        self.assertEqual(
            create_access_token.call_args.args[0],
            {
                "sub": str(user_id),
                "role": ROLE_ADMIN,
                "first_name": "Maya",
                "last_name": "Green",
            },
        )

    async def test_profile_name_update_rejects_missing_authorization(self) -> None:
        names = ProfileNameUpdate(first_name="Ava", last_name="Cook")

        with self.assertRaises(HTTPException) as context:
            await update_profile_names(names, None, {})

        self.assertEqual(context.exception.status_code, 401)

    async def test_profile_image_is_saved_and_returned_on_refresh(self) -> None:
        user_id = ObjectId()
        user = {"_id": user_id, "first_name": "Ava", "last_name": "Cook"}
        database = {"users": FakeUsersCollection(user)}
        image = "data:image/png;base64," + b64encode(
            b"\x89PNG\r\n\x1a\nimage"
        ).decode("ascii")
        update = ProfileNameUpdate(
            first_name="Ava", last_name="Cook", profile_image=image
        )
        with (
            patch(
                "app.api.auth_routes.decode_access_token",
                return_value={"sub": str(user_id)},
            ),
            patch(
                "app.api.auth_routes.decode_refresh_token",
                return_value={"sub": str(user_id)},
            ),
            patch("app.api.auth_routes.create_access_token", return_value="token") as token,
        ):
            result = await update_profile_names(update, "Bearer access", database)
            refreshed = await refresh_token(
                SimpleNamespace(cookies={"refresh_token": "refresh"}), database
            )
            await update_profile_names(
                ProfileNameUpdate(first_name="Ava", last_name="Cook"),
                "Bearer access",
                database,
            )

        self.assertEqual(user["profile_image"], image)
        self.assertEqual(result["profile_image"], image)
        self.assertEqual(refreshed["profile_image"], image)
        self.assertNotIn("profile_image", token.call_args.args[0])

        with (
            patch(
                "app.api.auth_routes.decode_access_token",
                return_value={"sub": str(user_id)},
            ),
            patch("app.api.auth_routes.create_access_token", return_value="token"),
        ):
            cleared = await update_profile_names(
                ProfileNameUpdate(first_name="Ava", last_name="Cook", profile_image=None),
                "Bearer access",
                database,
            )
        self.assertIsNone(user["profile_image"])
        self.assertIsNone(cleared["profile_image"])

    def test_profile_image_rejects_invalid_data(self) -> None:
        for image in (
            "data:image/svg+xml;base64,PHN2Zy8+",
            "data:image/png;base64,not-base64!",
            "data:image/jpeg;base64," + b64encode(b"not-a-jpeg").decode("ascii"),
        ):
            with self.subTest(image=image), self.assertRaises(ValidationError):
                ProfileNameUpdate(first_name="Ava", last_name="Cook", profile_image=image)


if __name__ == "__main__":
    unittest.main()
