import base64
import binascii

from bson import ObjectId
from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel, ConfigDict, Field, field_validator
from pymongo.errors import DuplicateKeyError
from pymongo.collation import Collation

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


def normalize_name(value: str) -> str:
    normalized = value.strip()
    if not normalized:
        raise ValueError("Name must not be blank")
    return normalized


class LoginCredentials(BaseModel):
    email: str
    password: str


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
            raise ValueError("Profile image must be a JPEG or PNG of at most 10 MB")
        try:
            image = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as error:
            raise ValueError("Profile image must contain valid base64 data") from error
        if len(image) > max_bytes or not image.startswith(signature):
            raise ValueError("Profile image must be a JPEG or PNG of at most 10 MB")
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

    return create_auth_response(user, request, response)


@router.post("/register", status_code=201)
async def register(
    credentials: RegistrationCredentials,
    request: Request,
    response: Response,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    email = credentials.email
    user = {
        "first_name": credentials.first_name,
        "last_name": credentials.last_name,
        "email": email,
        "password": hash_password(credentials.password),
        "role": ROLE_CHEF,
    }

    try:
        result = await db["users"].insert_one(user)
    except DuplicateKeyError as error:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        ) from error

    user["_id"] = result.inserted_id
    return create_auth_response(user, request, response)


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