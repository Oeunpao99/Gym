from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, not_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import CurrentUser, get_current_user
from app.models.user_session import UserSession
from app.schemas.security import EndedOut, SessionOut
from app.services import sessions

# Every login has the management role, so everyone here may see and sign out every device.
router = APIRouter(prefix="/api/security", tags=["security"])

HISTORY = 30


def _is_active():
    return and_(UserSession.ended_at.is_(None), UserSession.expires_at > datetime.now(timezone.utc))


def _out(row: UserSession, active: bool, current: CurrentUser) -> SessionOut:
    return SessionOut(
        id=row.id,
        user_name=row.user.name,
        device_name=row.device_name,
        ip=row.ip,
        location=row.location,
        created_at=row.created_at,
        last_seen_at=row.last_seen_at,
        active=active,
        current=row.id == current.session_id,
        new_device=row.new_device,
        needs_review=row.needs_review,
    )


def _list(db: Session, current: CurrentUser, *conditions) -> list[SessionOut]:
    """Devices that are signed in, followed by the latest that no longer are."""
    active = _is_active()
    query = db.query(UserSession).options(joinedload(UserSession.user)).filter(*conditions)
    newest = UserSession.created_at.desc()
    return [_out(row, True, current) for row in query.filter(active).order_by(newest)] + [
        _out(row, False, current) for row in query.filter(not_(active)).order_by(newest).limit(HISTORY)
    ]


@router.get("/sessions", response_model=list[SessionOut])
def list_sessions(db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    return _list(db, current)


@router.get("/alerts", response_model=list[SessionOut])
def list_alerts(db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    """New devices nobody has confirmed yet. A device never sees the alert about itself."""
    return _list(db, current, UserSession.needs_review.is_(True), UserSession.id != current.session_id)


def _other(db: Session, session_id: str, current: CurrentUser) -> UserSession:
    if session_id == current.session_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Use another device to do this for this one")
    row = db.get(UserSession, session_id)
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Device not found")
    return row


@router.post("/sessions/end-others", response_model=EndedOut)
def end_others(db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    ended = sessions.end(db, UserSession.id != current.session_id, UserSession.expires_at > datetime.now(timezone.utc))
    db.commit()
    return EndedOut(ended=ended)


@router.post("/sessions/{session_id}/end", status_code=204)
def end_session(session_id: str, db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    row = _other(db, session_id, current)
    row.needs_review = False
    sessions.end(db, UserSession.id == session_id)
    db.commit()


@router.post("/sessions/{session_id}/confirm", status_code=204)
def confirm_session(session_id: str, db: Session = Depends(get_db), current: CurrentUser = Depends(get_current_user)):
    _other(db, session_id, current).needs_review = False
    db.commit()
