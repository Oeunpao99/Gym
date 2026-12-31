from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from app.models.enums import UserRole
from app.security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


@dataclass
class CurrentUser:
    id: int
    username: str
    name: str
    role: UserRole
    branch: str | None


def get_current_user(token: str | None = Depends(oauth2_scheme)) -> CurrentUser:
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    payload = decode_access_token(token)
    # Tokens carrying a role that no longer exists are treated as invalid, forcing a new login.
    if not payload or payload.get("role") not in {role.value for role in UserRole}:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    return CurrentUser(
        id=payload["uid"],
        username=payload["sub"],
        name=payload["name"],
        role=UserRole(payload["role"]),
        branch=payload.get("branch"),
    )
