from pydantic import BaseModel, Field

from app.schemas.learning import UserProfile


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern="^[a-zA-Z0-9._-]+$")
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email_or_username: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile
