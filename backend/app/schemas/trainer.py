from datetime import date, datetime

from pydantic import Field

from app.models.enums import TrainerStatus
from app.schemas.common import ORMModel
from app.schemas.member import MemberOut


class TrainerIn(ORMModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str | None = Field("", max_length=40)
    email: str | None = Field("", max_length=255)
    specialty: str | None = Field("", max_length=120)
    branch: str | None = Field("", max_length=120)
    hire_date: date | None = None
    status: TrainerStatus = TrainerStatus.ACTIVE
    photo_url: str | None = ""
    notes: str | None = ""


class TrainerOut(TrainerIn):
    id: int


class StudentOut(ORMModel):
    member: MemberOut
    # Paid, Free, No payment yet or Needs to pay (no hours left).
    payment_status: str
    total_paid: float
    last_paid_at: datetime | None = None
    # Only visits made while this trainer was theirs.
    visits: int
    minutes_trained: int
    last_visit_at: datetime | None = None


class TrainerStudents(ORMModel):
    students: list[StudentOut]
    minutes_total: int
    minutes_this_month: int
