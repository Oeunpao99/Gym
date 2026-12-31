"""A trainer's students: what they paid and how long they trained together."""

from __future__ import annotations

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.member import Member
from app.models.purchase import Purchase
from app.models.visit import Visit
from app.schemas.trainer import StudentOut, TrainerStudents
from app.services.dates import today
from app.services.lifecycle import to_member_out


def _payment_status(minutes_left: int | None, purchases: int, total_paid: float) -> str:
    """Packages are paid when they are bought, so nobody has an unpaid invoice.
    What matters is whether the student has to buy hours again."""
    if minutes_left is not None and minutes_left <= 0:
        return "Needs to pay"
    if not purchases:
        return "No payment yet"
    return "Paid" if total_paid else "Free"


def trainer_students(db: Session, trainer_id: int) -> TrainerStudents:
    members = db.query(Member).filter(Member.trainer_id == trainer_id).order_by(Member.name).all()
    ids = [m.id for m in members]

    visits = {
        row.member_id: row
        for row in db.query(
            Visit.member_id,
            func.count().label("count"),
            func.coalesce(func.sum(Visit.minutes_used), 0).label("minutes"),
            func.max(Visit.checked_in_at).label("last"),
        )
        .filter(Visit.trainer_id == trainer_id, Visit.member_id.in_(ids))
        .group_by(Visit.member_id)
    }
    paid = {
        row.member_id: row
        for row in db.query(
            Purchase.member_id,
            func.count().label("count"),
            func.sum(Purchase.price).label("total"),
            func.max(Purchase.purchased_at).label("last"),
        )
        .filter(Purchase.member_id.in_(ids))
        .group_by(Purchase.member_id)
    }

    students = []
    for member in members:
        visit, purchase = visits.get(member.id), paid.get(member.id)
        total = float(purchase.total) if purchase else 0.0
        students.append(
            StudentOut(
                member=to_member_out(member),
                payment_status=_payment_status(member.minutes_left, purchase.count if purchase else 0, total),
                total_paid=total,
                last_paid_at=purchase.last if purchase else None,
                visits=visit.count if visit else 0,
                minutes_trained=visit.minutes if visit else 0,
                last_visit_at=visit.last if visit else None,
            )
        )

    # The trainer's own time also counts students who have since left them.
    minutes = db.query(func.coalesce(func.sum(Visit.minutes_used), 0)).filter(Visit.trainer_id == trainer_id)
    return TrainerStudents(
        students=students,
        minutes_total=minutes.scalar(),
        minutes_this_month=minutes.filter(Visit.checked_in_at >= today().replace(day=1)).scalar(),
    )
