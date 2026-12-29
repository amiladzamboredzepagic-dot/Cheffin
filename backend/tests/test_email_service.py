import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.email_service import EmailDeliveryError, send_verification_email


class FakeMailgunClient:
    def __init__(self, response: SimpleNamespace) -> None:
        self.response = response
        self.request: tuple[str, dict, dict] | None = None

    async def __aenter__(self) -> "FakeMailgunClient":
        return self

    async def __aexit__(self, *args: object) -> None:
        return None

    async def post(self, url: str, auth: tuple[str, str], data: dict):
        self.request = (url, {"auth": auth}, data)
        return self.response


class EmailServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_verification_email_uses_configured_mailgun_api(self) -> None:
        client = FakeMailgunClient(SimpleNamespace(is_success=True, status_code=200))
        with (
            patch("app.email_service.settings.mailgun_api_key", "test-key"),
            patch("app.email_service.settings.mailgun_domain", "sandbox.example"),
            patch(
                "app.email_service.settings.mailgun_from_email",
                "Cheffin <postmaster@sandbox.example>",
            ),
            patch(
                "app.email_service.settings.backend_base_url",
                "http://localhost:8000",
            ),
            patch("app.email_service.httpx.AsyncClient", return_value=client),
        ):
            await send_verification_email("ava@example.com", "<Ava>", "token-123")

        self.assertIsNotNone(client.request)
        url, options, data = client.request
        self.assertEqual(
            url,
            "https://api.mailgun.net/v3/sandbox.example/messages",
        )
        self.assertEqual(options["auth"], ("api", "test-key"))
        self.assertEqual(data["to"], "ava@example.com")
        self.assertIn(
            "http://localhost:8000/auth/verify-email?token=token-123",
            data["text"],
        )
        self.assertIn("token=token-123", data["text"])
        self.assertIn(
            '<a href="http://localhost:8000/auth/verify-email?token=token-123"',
            data["html"],
        )
        self.assertIn(
            ">http://localhost:8000/auth/verify-email?token=token-123</a>",
            data["html"],
        )
        self.assertIn("&lt;Ava&gt;", data["html"])

    async def test_mailgun_rejection_is_reported(self) -> None:
        client = FakeMailgunClient(SimpleNamespace(is_success=False, status_code=401))
        with (
            patch("app.email_service.settings.mailgun_api_key", "test-key"),
            patch("app.email_service.settings.mailgun_domain", "sandbox.example"),
            patch(
                "app.email_service.settings.mailgun_from_email",
                "postmaster@sandbox.example",
            ),
            patch("app.email_service.httpx.AsyncClient", return_value=client),
            self.assertRaises(EmailDeliveryError),
        ):
            await send_verification_email("ava@example.com", "Ava", "token-123")


if __name__ == "__main__":
    unittest.main()
