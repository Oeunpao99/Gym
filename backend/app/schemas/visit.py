from datetime import datetime

from pydantic import AwareDatetime

from app.schemas.common import ORMModel
from app.schemas.member import MemberOut


class CheckInRequest(ORMModel):
    member_id: int
    branch: str | None = None


class CheckOutRequest(ORMModel):
    # Set when the member left earlier than the moment staff press the button.
    checked_out_at: AwareDatetime | None = None


class VisitOut(ORMModel):
    id: int
    member_id: int
    member_name: str
    member_code: str
    photo_url: str | None = ""
    branch: str | None = ""
    checked_in_at: datetime
    checked_out_at: datetime | None = None
    minutes_used: int | None = None
    # The member's current balance; null means unlimited.
    minutes_left: int | None = None


class VisitLookup(ORMModel):
    member: MemberOut
    open_visit: VisitOut | None = None
    can_check_in: bool
    message: str
