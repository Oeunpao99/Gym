from pydantic import Field, field_validator

from app.schemas.common import ORMModel


class LoginRequest(ORMModel):
    username: str
    password: str
    device_id: str | None = Field(None, min_length=16, max_length=64)


class UserOut(ORMModel):
    username: str
    name: str
    role: str
    branch: str | None = None


class TokenResponse(ORMModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ChangePasswordRequest(ORMModel):
    current_password: str
    new_password: str = Field(min_length=8)

    @field_validator("new_password")
    @classmethod
    def _fits_bcrypt(cls, value: str) -> str:
        # bcrypt ignores everything after 72 bytes, so a longer password would be weaker than it looks.
        if len(value.encode()) > 72:
            raise ValueError("The new password is too long")
        return value
