import unittest
from copy import deepcopy
from types import SimpleNamespace
from unittest.mock import ANY, patch

from bson import ObjectId
from fastapi import HTTPException
from starlette.responses import Response

from app.api.auth_routes import (
    GoogleCredentials,
    ProfileNameUpdate,
    get_or_create_google_user,
    google_sign_in,
    verify_google_credential,
)


GOOGLE_PAYLOAD = {
    "sub": "google-user-123",
    "email": "ava@example.com",
    "email_verified": True,
    "given_name": "Ava",
    "family_name": "Cook",
    "picture": "https://lh3.googleusercontent.com/a/google-profile-photo",
}


class FakeGoogleUsers:
    def __init__(self, user: dict | None = None) -> None:
        self.user = deepcopy(user)

    async def find_one(self, query: dict, collation: object = None) -> dict | None:
        _ = collation
        if self.user is None:
            return None
        if "_id" in query:
            return self.user if self.user["_id"] == query["_id"] else None
        if "google_sub" in query:
            return (
                self.user
                if self.user.get("google_sub") == query["google_sub"]
                else None
            )
        if "email" in query:
            return (
                self.user
                if self.user["email"].casefold() == query["email"].casefold()
                else None
            )
        return None

    async def update_one(self, query: dict, update: dict) -> SimpleNamespace:
        if self.user is None or self.user["_id"] != query["_id"]:
            return SimpleNamespace(matched_count=0)
        expected_sub = query.get("$or")
        if expected_sub and self.user.get("google_sub") is not None:
            return SimpleNamespace(matched_count=0)
        allowed_profile_images = query.get("profile_image", {}).get("$in")
        if (
            allowed_profile_images is not None
            and self.user.get("profile_image") not in allowed_profile_images
        ):
            return SimpleNamespace(matched_count=0)
        self.user.update(update["$set"])
        return SimpleNamespace(matched_count=1)

    async def insert_one(self, user: dict) -> SimpleNamespace:
        user_id = ObjectId()
        self.user = deepcopy(user)
        self.user["_id"] = user_id
        return SimpleNamespace(inserted_id=user_id)


class GoogleAuthTests(unittest.IsolatedAsyncioTestCase):
    async def test_google_token_verification_uses_configured_audience(self) -> None:
        with (
            patch("app.api.auth_routes.settings.google_client_id", "client-id"),
            patch(
                "app.api.auth_routes.verify_oauth2_token",
                return_value=GOOGLE_PAYLOAD,
            ) as verify,
        ):
            payload = await verify_google_credential("google-id-token")

        self.assertEqual(payload, GOOGLE_PAYLOAD)
        verify.assert_called_once_with("google-id-token", ANY, "client-id")

    async def test_google_token_without_verified_email_is_rejected(self) -> None:
        with (
            patch("app.api.auth_routes.settings.google_client_id", "client-id"),
            patch(
                "app.api.auth_routes.verify_oauth2_token",
                return_value={**GOOGLE_PAYLOAD, "email_verified": False},
            ),
            self.assertRaises(HTTPException) as context,
        ):
            await verify_google_credential("google-id-token")

        self.assertEqual(context.exception.status_code, 401)

    async def test_google_sign_in_creates_a_user_and_returns_auth_response(self) -> None:
        users = FakeGoogleUsers()
        request = SimpleNamespace(url=SimpleNamespace(scheme="https"))

        with (
            patch(
                "app.api.auth_routes.verify_google_credential",
                return_value=GOOGLE_PAYLOAD,
            ),
            patch(
                "app.api.auth_routes.create_access_token",
                return_value="access-token",
            ),
            patch(
                "app.api.auth_routes.create_refresh_token",
                return_value="refresh-token",
            ),
        ):
            result = await google_sign_in(
                GoogleCredentials(credential="google-id-token"),
                request,
                Response(),
                {"users": users},
            )

        self.assertEqual(result["access_token"], "access-token")
        self.assertEqual(users.user["email"], "ava@example.com")
        self.assertEqual(users.user["google_sub"], GOOGLE_PAYLOAD["sub"])
        self.assertTrue(users.user["email_verified"])
        self.assertEqual(users.user["profile_image"], GOOGLE_PAYLOAD["picture"])
        self.assertNotIn("password", users.user)

    async def test_google_sign_in_links_existing_account_without_replacing_password(
        self,
    ) -> None:
        existing_user = {
            "_id": ObjectId(),
            "email": "AVA@example.com",
            "password": "existing-password-hash",
            "first_name": "Ava",
            "last_name": "Cook",
        }
        users = FakeGoogleUsers(existing_user)

        user = await get_or_create_google_user(GOOGLE_PAYLOAD, users)

        self.assertEqual(user["google_sub"], GOOGLE_PAYLOAD["sub"])
        self.assertEqual(user["password"], "existing-password-hash")
        self.assertTrue(user["email_verified"])
        self.assertEqual(user["profile_image"], GOOGLE_PAYLOAD["picture"])

    async def test_google_sign_in_does_not_replace_an_existing_profile_image(
        self,
    ) -> None:
        existing_image = "data:image/png;base64,iVBORw0KGgo="
        existing_user = {
            "_id": ObjectId(),
            "email": "ava@example.com",
            "google_sub": GOOGLE_PAYLOAD["sub"],
            "profile_image": existing_image,
        }

        user = await get_or_create_google_user(
            GOOGLE_PAYLOAD,
            FakeGoogleUsers(existing_user),
        )

        self.assertEqual(user["profile_image"], existing_image)

    async def test_google_sign_in_ignores_non_google_profile_image_urls(
        self,
    ) -> None:
        payload = {**GOOGLE_PAYLOAD, "picture": "https://images.example.com/photo"}

        user = await get_or_create_google_user(payload, FakeGoogleUsers())

        self.assertNotIn("profile_image", user)

    def test_profile_update_accepts_google_profile_photo_url(self) -> None:
        profile = ProfileNameUpdate(
            first_name="Ava",
            last_name="Cook",
            profile_image=GOOGLE_PAYLOAD["picture"],
        )

        self.assertEqual(profile.profile_image, GOOGLE_PAYLOAD["picture"])


if __name__ == "__main__":
    unittest.main()
