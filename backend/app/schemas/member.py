from datetime import date

from app.schemas.common import ORMModel
from app.schemas.purchase import PaymentMethod


class MemberCreate(ORMModel):
    name: str
    email: str | None = ""
    phone: str | None = ""
    membership_type: str
    join_date: date | None = None
    remarks: str | None = ""
    photo_url: str | None = ""
    member_code: str | None = None
    branch: str | None = None
    promotion_id: int | None = None
    # How they paid for the first package; required unless it is free.
    payment_method: PaymentMethod | None = None
    trainer_id: int | None = None
    # Set when a lead becomes a member.
    lead_id: int | None = None


class MemberUpdate(ORMModel):
    """Contact details only: packages and hours change by selling a package."""

    name: str
    email: str | None = ""
    phone: str | None = ""
    join_date: date | None = None
    remarks: str | None = ""
    photo_url: str | None = ""
    branch: str | None = None
    trainer_id: int | None = None


class MemberOut(ORMModel):
    id: int
    member_code: str
    name: str
    email: str | None = ""
    phone: str | None = ""
    membership_type: str
    join_date: date | None = None
    status: str
    remarks: str | None = ""
    photo_url: str | None = ""
    branch: str | None = None
    promotion_id: int | None = None
    trainer_id: int | None = None
    promotion_applied: str | None = None
    trainer_name: str | None = None
    minutes_left: int | None = None
