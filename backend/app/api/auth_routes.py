import logging
import asyncio
import base64
import binascii
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode, urlsplit

from bson import ObjectId
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response
from fastapi.responses import RedirectResponse
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2.id_token import verify_oauth2_token
from motor.motor_asyncio import AsyncIOMotorCollection, AsyncIOMotorDatabase
from pydantic import BaseModel, ConfigDict, Field, field_validator
from pymongo.errors import DuplicateKeyError
from pymongo.collation import Collation
from requests.exceptions import RequestException

from app.core.config import settings
from app.email_service import (
    EmailDeliveryError,
    EmailServiceNotConfigured,
    is_mailgun_configured,
    send_verification_email,
)
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)
from app.core.roles import ROLE_CHEF
from app.db.database import get_database

router = APIRouter(prefix="/auth", tags=["auth"])
EMAIL_COLLATION = Collation(locale="en", strength=2)
logger = logging.getLogger(__name__)


def is_google_profile_image_url(value: str) -> bool:
    if len(value) > 2048:
        return False
    try:
        parsed = urlsplit(value)
        hostname = parsed.hostname
        port = parsed.port
    except ValueError:
        return False

    return (
        parsed.scheme == "https"
        and hostname is not None
        and (
            hostname == "googleusercontent.com"
            or hostname.endswith(".googleusercontent.com")
            or hostname == "ggpht.com"
            or hostname.endswith(".ggpht.com")
        )
        and parsed.username is None
        and parsed.password is None
        and port in (None, 443)
    )


def normalize_name(value: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError("Name must not be blank")
    return normalized


class LoginCredentials(BaseModel):
    email: str
    password: str


class GoogleCredentials(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


class RegistrationCredentials(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = Field(
        min_length=3,
        max_length=320,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
    )
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("first_name", "last_name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        return normalize_name(value)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if not any(character.isupper() for character in value):
            raise ValueError("Password must contain an uppercase letter")
        if not any(
            not character.isalnum() and not character.isspace()
            for character in value
        ):
            raise ValueError("Password must contain a special symbol")
        return value


class VerificationEmailRequest(BaseModel):
    email: str = Field(
        min_length=3,
        max_length=320,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
    )

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class ProfileNameUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    profile_image: str | None = None

    @field_validator("first_name", "last_name")
    @classmethod
    def normalize_name_fields(cls, value: str) -> str:
        return normalize_name(value)

    @field_validator("profile_image")
    @classmethod
    def validate_profile_image(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if is_google_profile_image_url(value):
            return value
        prefix, separator, encoded = value.partition(",")
        signatures = {
            "data:image/jpeg;base64": b"\xff\xd8\xff",
            "data:image/png;base64": b"\x89PNG\r\n\x1a\n",
        }
        signature = signatures.get(prefix)
        max_bytes = 10 * 1024 * 1024
        if (
            not separator
            or signature is None
            or len(encoded) > ((max_bytes + 2) // 3) * 4
        ):
            raise ValueError(
                "Profile image must be a JPEG or PNG of at most 10 MB, "
                "or a Google profile photo URL"
            )
        try:
            image = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as error:
            raise ValueError("Profile image must contain valid base64 data") from error
        if len(image) > max_bytes or not image.startswith(signature):
            raise ValueError(
                "Profile image must be a JPEG or PNG of at most 10 MB, "
                "or a Google profile photo URL"
            )
        return value


def create_auth_response(
    user: dict,
    request: Request,
    response: Response,
) -> dict[str, str | None]:
    first_name = user.get("first_name", "")
    last_name = user.get("last_name", "")
    role = user.get("role", ROLE_CHEF)
    token_payload = {
        "sub": str(user["_id"]),
        "role": role,
        "first_name": first_name,
        "last_name": last_name,
    }
    access_token = create_access_token(token_payload)
    refresh_token = create_refresh_token(token_payload)

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/auth/refresh",
        max_age=7 * 86400,
    )
    return {
        "access_token": access_token,
        "user_id": str(user["_id"]),
        "token_type": "bearer",
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "profile_image": user.get("profile_image"),
    }


def create_email_verification_token() -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    return token, token_hash


async def deliver_verification_email(
    email: str,
    first_name: str,
    token: str,
) -> None:
    try:
        await send_verification_email(email, first_name, token)
    except EmailServiceNotConfigured as error:
        raise HTTPException(
            status_code=503,
            detail="Email verification is not configured",
        ) from error
    except EmailDeliveryError as error:
        logger.error(
            "Mailgun verification send failed with status %s",
            error.status_code or "request error",
        )
        detail = "Could not send verification email"
        if error.status_code is not None:
            detail += f" (Mailgun status {error.status_code})"
        raise HTTPException(
            status_code=502,
            detail=detail,
        ) from error


async def verify_google_credential(credential: str) -> dict[str, Any]:
    if not settings.google_client_id:
        raise HTTPException(
            status_code=503,
            detail="Google sign-in is not configured",
        )

    try:
        payload = await asyncio.to_thread(
            verify_oauth2_token,
            credential,
            GoogleRequest(),
            settings.google_client_id,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=401,
            detail="Invalid Google credential",
        ) from error
    except (GoogleAuthError, RequestException) as error:
        raise HTTPException(
            status_code=503,
            detail="Google sign-in is temporarily unavailable",
        ) from error

    if (
        payload.get("email_verified") is not True
        or not isinstance(payload.get("sub"), str)
        or not isinstance(payload.get("email"), str)
        or not payload["sub"]
        or not payload["email"].strip()
    ):
        raise HTTPException(
            status_code=401,
            detail="Google account does not have a verified email",
        )
    return payload


async def get_or_create_google_user(
    payload: dict[str, Any],
    users: AsyncIOMotorCollection,
) -> dict[str, Any]:
    google_sub = payload["sub"]
    email = payload["email"].strip().lower()
    picture = payload.get("picture")
    google_picture = (
        picture
        if isinstance(picture, str) and is_google_profile_image_url(picture)
        else None
    )

    user = await users.find_one({"google_sub": google_sub})
    if user is not None:
        user = await add_google_profile_image(user, google_picture, users)
        return user

    user = await users.find_one({"email": email}, collation=EMAIL_COLLATION)
    if user is not None:
        linked_user = user.get("google_sub")
        if linked_user is not None and linked_user != google_sub:
            raise HTTPException(
                status_code=409,
                detail="This email is already linked to another Google account",
            )
        if linked_user is None:
            result = await users.update_one(
                {
                    "_id": user["_id"],
                    "$or": [
                        {"google_sub": {"$exists": False}},
                        {"google_sub": None},
                    ],
                },
                {
                    "$set": {
                        "google_sub": google_sub,
                        "email_verified": True,
                    }
                },
            )
            if result.matched_count == 0:
                user = await users.find_one({"_id": user["_id"]})
                if user is None or user.get("google_sub") != google_sub:
                    raise HTTPException(
                        status_code=409,
                        detail="This email is already linked to another Google account",
                    )
            else:
                user["google_sub"] = google_sub
                user["email_verified"] = True
        user = await add_google_profile_image(user, google_picture, users)
        return user

    full_name = payload.get("name")
    if not isinstance(full_name, str):
        full_name = ""
    fallback_first, _, fallback_last = full_name.partition(" ")
    given_name = payload.get("given_name")
    family_name = payload.get("family_name")
    user = {
        "first_name": (given_name if isinstance(given_name, str) else "")
        or fallback_first
        or "Google",
        "last_name": (family_name if isinstance(family_name, str) else "")
        or fallback_last
        or "User",
        "email": email,
        "email_verified": True,
        "google_sub": google_sub,
        "role": ROLE_CHEF,
    }
    if google_picture is not None:
        user["profile_image"] = google_picture
    try:
        result = await users.insert_one(user)
    except DuplicateKeyError as error:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists; please try again",
        ) from error

    user["_id"] = result.inserted_id
    return user


async def add_google_profile_image(
    user: dict[str, Any],
    google_picture: str | None,
    users: AsyncIOMotorCollection,
) -> dict[str, Any]:
    if google_picture is None or user.get("profile_image"):
        return user

    result = await users.update_one(
        {
            "_id": user["_id"],
            "profile_image": {"$in": [None, ""]},
        },
        {"$set": {"profile_image": google_picture}},
    )
    if result.matched_count:
        user["profile_image"] = google_picture
        return user

    return await users.find_one({"_id": user["_id"]}) or user


@router.patch("/profile")
async def update_profile_names(
    names: ProfileNameUpdate,
    authorization: str | None = Header(default=None),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    if authorization is None or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")

    payload = decode_access_token(authorization.removeprefix("Bearer "))
    subject = payload.get("sub") if payload else None
    if not isinstance(subject, str) or not ObjectId.is_valid(subject):
        raise HTTPException(status_code=401, detail="Unauthorized")

    users = db["users"]
    user_id = ObjectId(subject)
    updates: dict[str, str | None] = {
        "first_name": names.first_name,
        "last_name": names.last_name,
    }
    if "profile_image" in names.model_fields_set:
        updates["profile_image"] = names.profile_image
    update_result = await users.update_one(
        {"_id": user_id},
        {"$set": updates},
    )
    if update_result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Account not found")

    role = payload.get("role", ROLE_CHEF)
    access_token = create_access_token(
        {
            "sub": subject,
            "role": role,
            "first_name": names.first_name,
            "last_name": names.last_name,
        }
    )
    result: dict[str, str | None] = {
        "access_token": access_token,
        "user_id": subject,
        "first_name": names.first_name,
        "last_name": names.last_name,
        "role": role,
    }
    if "profile_image" in names.model_fields_set:
        result["profile_image"] = names.profile_image
    return result


@router.post("/login")
async def login(
    credentials: LoginCredentials,
    request: Request,
    response: Response,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    email = credentials.email.strip()
    user = await db["users"].find_one(
        {"email": email},
        collation=EMAIL_COLLATION,
    )
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("email_verified") is False:
        raise HTTPException(status_code=403, detail="Email address is not verified")

    return create_auth_response(user, request, response)


@router.post("/google")
async def google_sign_in(
    credentials: GoogleCredentials,
    request: Request,
    response: Response,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    payload = await verify_google_credential(credentials.credential)
    user = await get_or_create_google_user(payload, db["users"])
    return create_auth_response(user, request, response)


@router.post("/register", status_code=201)
async def register(
    credentials: RegistrationCredentials,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    if not is_mailgun_configured():
        raise HTTPException(
            status_code=503,
            detail="Email verification is not configured",
        )

    email = credentials.email
    token, token_hash = create_email_verification_token()
    user = {
        "first_name": credentials.first_name,
        "last_name": credentials.last_name,
        "email": email,
        "password": hash_password(credentials.password),
        "role": ROLE_CHEF,
        "email_verified": False,
        "email_verification_token_hash": token_hash,
        "email_verification_expires_at": datetime.now(timezone.utc)
        + timedelta(hours=24),
    }

    try:
        result = await db["users"].insert_one(user)
    except DuplicateKeyError as error:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        ) from error

    await deliver_verification_email(email, credentials.first_name, token)
    return {"message": "verification_email_sent"}


@router.post("/verification/resend", status_code=202)
async def resend_verification_email(
    request: VerificationEmailRequest,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    if not is_mailgun_configured():
        raise HTTPException(
            status_code=503,
            detail="Email verification is not configured",
        )

    users = db["users"]
    user = await users.find_one(
        {"email": request.email},
        collation=EMAIL_COLLATION,
    )
    if user is not None and user.get("email_verified") is False:
        token, token_hash = create_email_verification_token()
        update_result = await users.update_one(
            {"_id": user["_id"], "email_verified": False},
            {
                "$set": {
                    "email_verification_token_hash": token_hash,
                    "email_verification_expires_at": datetime.now(timezone.utc)
                    + timedelta(hours=24),
                }
            },
        )
        if update_result.matched_count:
            await deliver_verification_email(
                request.email,
                user.get("first_name", ""),
                token,
            )

    return {"message": "If the account needs verification, an email was sent."}


@router.get("/verify-email")
async def verify_email(
    token: str = Query(min_length=1, max_length=256),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    user = await db["users"].find_one(
        {"email_verification_token_hash": token_hash}
    )
    result = "invalid"
    if user is not None:
        expires_at = user.get("email_verification_expires_at")
        if isinstance(expires_at, datetime):
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                update = await db["users"].update_one(
                    {
                        "_id": user["_id"],
                        "email_verified": False,
                        "email_verification_token_hash": token_hash,
                        "email_verification_expires_at": {
                            "$gt": datetime.now(timezone.utc)
                        },
                    },
                    {
                        "$set": {"email_verified": True},
                        "$unset": {
                            "email_verification_token_hash": "",
                            "email_verification_expires_at": "",
                        },
                    },
                )
                if update.matched_count:
                    result = "success"
            else:
                result = "expired"

    redirect_params = {"status": result}
    if result == "success":
        email = user.get("email")
        if isinstance(email, str):
            redirect_params["email"] = email

    return RedirectResponse(
        f"{settings.frontend_base_url.rstrip('/')}/verify-email?"
        f"{urlencode(redirect_params)}",
        status_code=303,
    )


@router.post("/refresh")
async def refresh_token(
    request: Request,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Refresh token missing")

    payload = decode_refresh_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    subject = payload.get("sub")
    if not isinstance(subject, str) or not ObjectId.is_valid(subject):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = await db["users"].find_one({"_id": ObjectId(subject)})
    if user is None:
        raise HTTPException(status_code=401, detail="Account no longer exists")

    role = user.get("role", ROLE_CHEF)
    first_name = user.get("first_name", "")
    last_name = user.get("last_name", "")
    new_access_token = create_access_token(
        {
            "sub": subject,
            "role": role,
            "first_name": first_name,
            "last_name": last_name,
        }
    )
    return {
        "access_token": new_access_token,
        "user_id": subject,
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "profile_image": user.get("profile_image"),
    }


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(key="refresh_token", path="/auth/refresh")
    return {"message": "Logged out successfully"}