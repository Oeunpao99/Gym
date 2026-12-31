from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import CurrentUser, get_current_user
from app.models.user import User
from app.models.user_session import UserSession
from app.schemas.auth import ChangePasswordRequest, LoginRequest, TokenResponse, UserOut
from app.security import hash_password, verify_password
from app.services import sessions
from app.services.auth_service import authenticate, issue_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = authenticate(db, payload.username, payload.password)
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid login")
    token = issue_token(user, sessions.begin(db, user, payload.device_id, request).id)
    return TokenResponse(
        access_token=token,
        user=UserOut(username=user.username, name=user.name, role=user.role.value, branch=user.branch),
    )


@router.post("/logout", status_code=204)
def logout(db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    sessions.end(db, UserSession.id == current.session_id)
    db.commit()


@router.post("/change-password", status_code=204)
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current: CurrentUser = Depends(get_current_user),
):
    user = db.get(User, current.id)
    # 400 and not 401, because the app signs people out on 401.
    if not user or not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The current password is not correct.")
    if payload.new_password == payload.current_password:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The new password must be different from the current one.")
    user.password_hash = hash_password(payload.new_password)
    # Anyone who got in with the old password is signed out.
    sessions.end(db, UserSession.user_id == user.id, UserSession.id != current.session_id)
    db.commit()
