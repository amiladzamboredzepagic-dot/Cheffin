from html import escape
from urllib.parse import quote, urlencode

import httpx

from app.core.config import settings


class EmailServiceNotConfigured(Exception):
    pass


class EmailDeliveryError(Exception):
    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


def is_mailgun_configured() -> bool:
    return all(
        (
            settings.mailgun_api_key,
            settings.mailgun_domain,
            settings.mailgun_from_email,
        )
    )


async def send_verification_email(
    email: str,
    first_name: str,
    token: str,
) -> None:
    if not is_mailgun_configured():
        raise EmailServiceNotConfigured("Mailgun is not configured")

    verification_url = (
        f"{settings.backend_base_url.rstrip('/')}/auth/verify-email?"
        f"{urlencode({'token': token})}"
    )
    safe_first_name = escape(first_name)
    safe_verification_url = escape(verification_url, quote=True)
    text = (
        f"Hi {first_name},\n\n"
        f"Verify your Cheffin email address: {verification_url}\n\n"
        "This link expires in 24 hours."
    )
    html = (
        f"<p>Hi {safe_first_name},</p>"
        f'<p><a href="{safe_verification_url}" '
        'style="display:inline-block;padding:12px 20px;'
        'background-color:#5c233e;color:#ffffff;text-decoration:none;'
        'border-radius:8px;font-weight:600">'
        "Verify your Cheffin email address</a></p>"
        f"<p>If the button doesn't work, copy and paste this link:</p>"
        f'<p><a href="{safe_verification_url}">{safe_verification_url}</a></p>'
        "<p>This link expires in 24 hours.</p>"
    )
    url = (
        f"{settings.mailgun_api_base_url.rstrip('/')}/v3/"
        f"{quote(settings.mailgun_domain or '', safe='')}/messages"
    )

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                url,
                auth=("api", settings.mailgun_api_key),
                data={
                    "from": settings.mailgun_from_email,
                    "to": email,
                    "subject": "Verify your Cheffin email",
                    "text": text,
                    "html": html,
                },
            )
    except httpx.RequestError as error:
        raise EmailDeliveryError("Mailgun request failed") from error

    if not response.is_success:
        raise EmailDeliveryError(
            f"Mailgun returned status {response.status_code}",
            status_code=response.status_code,
        )
