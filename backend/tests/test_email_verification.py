import hashlib
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from bson import ObjectId
from fastapi import HTTPException
from starlette.responses import Response

from app.api.auth_routes import (
    LoginCredentials,
    RegistrationCredentials,
    login,
    register,
    verify_email,
)


class FakeUsers:
    def __init__(self) -> None:
        self.documents: list[dict] = []

    async def find_one(
        self, query: dict, collation: object = None
    ) -> dict | None:
        _ = collation
        for document in self.documents:
            if all(
                document.get(key) == value
                for key, value in query.items()
            ):
                return document
        return None

    async def insert_one(self, document: dict) -> SimpleNamespace:
        stored = {**document, "_id": ObjectId()}
        self.documents.append(stored)
        return SimpleNamespace(inserted_id=stored["_id"])

    async def update_one(
        self, query: dict, update: dict
    ) -> SimpleNamespace:
        for document in self.documents:
            matches = True
            for key, expected in query.items():
                actual = document.get(key)
                if isinstance(expected, dict) and "$gt" in expected:
                    matches = actual is not None and actual > expected["$gt"]
                else:
                    matches = actual == expected
                if not matches:
                    break
            if matches:
                document.update(update.get("$set", {}))
                for key in update.get("$unset", {}):
                    document.pop(key, None)
                return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)


class EmailVerificationTests(unittest.IsolatedAsyncioTestCase):
    async def test_registration_sends_hashed_expiring_token_without_signing_in(
        self,
    ) -> None:
        users = FakeUsers()
        credentials = RegistrationCredentials(
            first_name="Ava",
            last_name="Cook",
            email="AVA@example.com",
            password="Secure!Pass1",
        )

        with (
            patch("app.api.auth_routes.is_mailgun_configured", return_value=True),
            patch(
                "app.api.auth_routes.create_email_verification_token",
                return_value=("raw-token", "hashed-token"),
            ),
            patch(
                "app.api.auth_routes.hash_password",
                return_value="password-hash",
            ),
            patch(
                "app.api.auth_routes.send_verification_email",
                new_callable=AsyncMock,
            ) as send_email,
        ):
            result = await register(credentials, {"users": users})

        user = users.documents[0]
        self.assertEqual(result["message"], "verification_email_sent")
        self.assertFalse(user["email_verified"])
        self.assertEqual(user["email"], "ava@example.com")
        self.assertEqual(user["email_verification_token_hash"], "hashed-token")
        self.assertNotIn("raw-token", user.values())
        self.assertGreater(
            user["email_verification_expires_at"],
            datetime.now(timezone.utc),
        )
        send_email.assert_awaited_once_with("ava@example.com", "Ava", "raw-token")

    async def test_verification_consumes_token_and_redirects_to_success_page(
        self,
    ) -> None:
        users = FakeUsers()
        users.documents.append(
            {
                "_id": ObjectId(),
                "email": "ava@example.com",
                "email_verified": False,
                "email_verification_token_hash": (
                    hashlib.sha256(b"verification-token").hexdigest()
                ),
                "email_verification_expires_at": datetime.now(timezone.utc)
                + timedelta(hours=1),
            }
        )

        with patch(
            "app.api.auth_routes.settings.frontend_base_url",
            "http://localhost:5173",
        ):
            response = await verify_email(
                "verification-token",
                {"users": users},
            )

        self.assertEqual(response.status_code, 303)
        self.assertEqual(
            response.headers["location"],
            "http://localhost:5173/verify-email?status=success&email=ava%40example.com",
        )
        self.assertTrue(users.documents[0]["email_verified"])
        self.assertNotIn("email_verification_token_hash", users.documents[0])

    async def test_unverified_password_login_is_rejected(self) -> None:
        users = FakeUsers()
        users.documents.append(
            {
                "_id": ObjectId(),
                "email": "ava@example.com",
                "password": "password-hash",
                "email_verified": False,
            }
        )

        with (
            patch("app.api.auth_routes.verify_password", return_value=True),
            self.assertRaises(HTTPException) as context,
        ):
            await login(
                LoginCredentials(email="ava@example.com", password="anything"),
                SimpleNamespace(url=SimpleNamespace(scheme="https")),
                Response(),
                {"users": users},
            )

        self.assertEqual(context.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
