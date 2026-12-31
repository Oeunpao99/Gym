"""Keeps track of which devices are signed in."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import unquote

from fastapi import Request
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user import User
from app.models.user_session import UserSession

# "Last active" does not need a write on every request.
SEEN_EVERY = timedelta(minutes=2)

# The first match wins: Edge and others also call themselves Chrome, and Chrome calls itself Safari.
BROWSERS = (
    ("Edg", "Edge"),
    ("OPR/", "Opera"),
    ("SamsungBrowser", "Samsung Internet"),
    ("Firefox", "Firefox"),
    ("FxiOS", "Firefox"),
    ("CriOS", "Chrome"),
    ("Chrome", "Chrome"),
    ("Safari", "Safari"),
)
SYSTEMS = (
    ("iPhone", "iPhone"),
    ("iPad", "iPad"),
    ("Android", "Android"),
    ("Windows", "Windows"),
    ("Macintosh", "Mac"),
    ("CrOS", "Chromebook"),
    ("Linux", "Linux"),
)


def device_name(user_agent: str) -> str:
    browser = next((name for key, name in BROWSERS if key in user_agent), "Unknown browser")
    system = next((name for key, name in SYSTEMS if key in user_agent), "unknown device")
    return f"{browser} on {system}"


def _ip(request: Request) -> str | None:
    # Vercel sets this header itself, so visitors cannot fake it there.
    if settings.serverless:
        address = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    else:
        address = request.client.host if request.client else ""
    return address[:45] or None


def _location(request: Request) -> str | None:
    """A rough place from Vercel, such as "Phnom Penh, KH"."""
    if not settings.serverless:
        return None
    parts = (request.headers.get("x-vercel-ip-city"), request.headers.get("x-vercel-ip-country"))
    return ", ".join(unquote(part) for part in parts if part)[:120] or None


def begin(db: Session, user: User, device_id: str | None, request: Request) -> UserSession:
    earlier = db.query(UserSession.id).filter(UserSession.user_id == user.id)
    known = device_id is not None and earlier.filter(UserSession.device_id == device_id).first() is not None
    # The very first sign-in has nothing to be compared with.
    is_new = not known and earlier.first() is not None
    now = datetime.now(timezone.utc)
    session = UserSession(
        id=uuid.uuid4().hex,
        user_id=user.id,
        device_id=device_id or uuid.uuid4().hex,
        device_name=device_name(request.headers.get("user-agent", "")),
        ip=_ip(request),
        location=_location(request),
        created_at=now,
        last_seen_at=now,
        expires_at=now + timedelta(minutes=settings.access_token_expire_minutes),
        new_device=is_new,
        needs_review=is_new,
    )
    db.add(session)
    db.commit()
    return session


def is_open(db: Session, session_id: str, user_id: int) -> bool:
    """Whether this sign-in still counts. Also notes that the device is in use."""
    found = (
        db.query(UserSession.id)
        .filter(UserSession.id == session_id, UserSession.user_id == user_id, UserSession.ended_at.is_(None))
        .first()
    )
    if not found:
        return False
    now = datetime.now(timezone.utc)
    touched = db.execute(
        update(UserSession)
        .where(UserSession.id == session_id, UserSession.last_seen_at < now - SEEN_EVERY)
        .values(last_seen_at=now)
        .execution_options(synchronize_session=False)
    )
    if touched.rowcount:
        db.commit()
    return True


def end(db: Session, *conditions) -> int:
    """Sign out every open sign-in that matches. The caller commits."""
    result = db.execute(
        update(UserSession)
        .where(UserSession.ended_at.is_(None), *conditions)
        .values(ended_at=datetime.now(timezone.utc))
        .execution_options(synchronize_session=False)
    )
    return result.rowcount
