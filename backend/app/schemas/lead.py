from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.common import ORMModel


class LeadMessageOut(ORMModel):
    id: int
    sender: str
    text: str
    created_at: datetime


class LeadOut(ORMModel):
    id: int
    name: str
    phone: str | None
    telegram_username: str | None
    telegram_link: str
    photo_url: str | None
    bio: str | None
    goal: str | None
    start_when: str | None
    package: str | None
    rating: str
    stage: str
    needs_reply: bool
    notes: str | None
    member_id: int | None
    created_at: datetime
    contacted_at: datetime | None
    converted_at: datetime | None


class LeadDetail(LeadOut):
    messages: list[LeadMessageOut]


class LeadUpdate(ORMModel):
    # A lead becomes a Customer only by registering them as a member.
    stage: Literal["New", "Contacted", "Lost"] | None = None
    notes: str | None = None


class LeadReply(ORMModel):
    text: str = Field(min_length=1, max_length=2000)


class BotStatus(ORMModel):
    configured: bool
    # Online, staff connect the bot with a button; on a computer it connects by itself.
    hosted: bool
    connected: bool
    username: str | None
    error: str | None
