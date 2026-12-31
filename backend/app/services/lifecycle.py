"""A member's status comes from their hour balance; it is never stored."""

from __future__ import annotations

from app.models.member import Member
from app.schemas.member import MemberOut
from app.services.hours import hours_status


def to_member_out(member: Member) -> MemberOut:
    out = MemberOut.model_validate(member)
    out.status = hours_status(member.minutes_left)
    return out
