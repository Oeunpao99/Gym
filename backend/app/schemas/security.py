from datetime import datetime

from app.schemas.common import ORMModel


class SessionOut(ORMModel):
    id: str
    user_name: str
    device_name: str
    ip: str | None
    location: str | None
    created_at: datetime
    last_seen_at: datetime
    # Signed in now, as opposed to signed out or expired.
    active: bool
    # The device that is asking.
    current: bool
    new_device: bool
    needs_review: bool


class EndedOut(ORMModel):
    ended: int
