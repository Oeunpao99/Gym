"""GET /api/reports/summary: the figures on the dashboard."""

from __future__ import annotations

from datetime import date

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.checkin import Checkin
from app.models.member import Member
from app.models.purchase import Purchase
from app.models.visit import Visit
from app.services.dates import today
from app.services.hours import LOW_MINUTES


def _branch_filter(query, model, branch: str | None):
    if branch:
        return query.filter(model.branch == branch)
    return query


def _sales(db: Session, branch: str | None, *conditions) -> tuple[int, float]:
    count, total = (
        _branch_filter(db.query(func.count(), func.coalesce(func.sum(Purchase.price), 0)), Purchase, branch)
        .filter(*conditions)
        .one()
    )
    return count, float(total)


def monthly_activity(db: Session, branch: str | None, months: int = 12) -> list[dict]:
    """Income, packages sold and members joined per month, oldest first, up to today."""
    now = today()
    # Months counted from year 0, which makes stepping across years plain subtraction.
    current = now.year * 12 + now.month - 1
    keys = [f"{m // 12:04d}-{m % 12 + 1:02d}" for m in range(current - months + 1, current + 1)]
    start = date.fromisoformat(f"{keys[0]}-01")

    sold_month = func.to_char(Purchase.purchased_at, "YYYY-MM")
    sales = {
        month: (count, float(total))
        for month, count, total in _branch_filter(
            db.query(sold_month, func.count(), func.sum(Purchase.price)), Purchase, branch
        )
        .filter(Purchase.purchased_at >= start)
        .group_by(sold_month)
    }
    joined_month = func.to_char(Member.join_date, "YYYY-MM")
    joined = dict(
        _branch_filter(db.query(joined_month, func.count()), Member, branch)
        .filter(Member.join_date >= start, Member.join_date <= now)
        .group_by(joined_month)
        .all()
    )
    return [
        {
            "month": key,
            "sales": sales.get(key, (0, 0.0))[1],
            "packages_sold": sales.get(key, (0, 0.0))[0],
            "joined": joined.get(key, 0),
        }
        for key in keys
    ]


def build_summary(db: Session, branch: str | None) -> dict:
    now = today()

    def members_where(*conditions) -> int:
        return _branch_filter(db.query(Member), Member, branch).filter(*conditions).count()

    active = members_where(or_(Member.minutes_left.is_(None), Member.minutes_left > 0))
    low_hours = members_where(Member.minutes_left > 0, Member.minutes_left <= LOW_MINUTES)
    no_hours = members_where(Member.minutes_left <= 0)
    in_gym = _branch_filter(db.query(Visit), Visit, branch).filter(Visit.checked_out_at.is_(None)).count()
    checkins_today = _branch_filter(db.query(Visit), Visit, branch).filter(func.date(Visit.checked_in_at) == now).count()
    sold_today, sales_today = _sales(db, branch, func.date(Purchase.purchased_at) == now)
    sold_month, sales_month = _sales(db, branch, Purchase.purchased_at >= now.replace(day=1))

    by_membership_type = (
        _branch_filter(db.query(func.coalesce(Member.membership_type, "Unassigned").label("label"), func.count().label("count")), Member, branch)
        .group_by("label")
        .order_by(func.count().desc())
        .all()
    )

    by_branch = (
        db.query(func.coalesce(Member.branch, "Unassigned").label("label"), func.count().label("count"))
        .group_by("label")
        .order_by(func.count().desc())
        .all()
    )
    if branch:
        by_branch = [row for row in by_branch if row.label == branch]

    recent_rows = (
        _branch_filter(
            db.query(
                Checkin,
                Member.name.label("member_name"),
                Member.membership_type.label("membership_type"),
                Member.status.label("member_status"),
            ),
            Checkin,
            branch,
        )
        .outerjoin(Member, Member.id == Checkin.member_id)
        .order_by(Checkin.id.desc())
        .limit(10)
        .all()
    )
    recent_checkins = [
        {
            "id": checkin.id,
            "member_id": checkin.member_id,
            "member_code": checkin.member_code,
            "scanned_at": checkin.scanned_at,
            "branch": checkin.branch,
            "result": checkin.result,
            "notes": checkin.notes,
            "member_name": member_name,
            "membership_type": membership_type,
            "status": member_status.value if hasattr(member_status, "value") else member_status,
        }
        for checkin, member_name, membership_type, member_status in recent_rows
    ]

    by_membership_type_out = [{"label": row.label, "count": row.count} for row in by_membership_type]
    by_branch_out = [{"label": row.label, "count": row.count} for row in by_branch]

    return {
        "date": now,
        "active_members": active,
        "low_hours": low_hours,
        "no_hours": no_hours,
        "in_gym": in_gym,
        "checkins_today": checkins_today,
        "sales_today": sales_today,
        "packages_sold_today": sold_today,
        "sales_this_month": sales_month,
        "packages_sold_this_month": sold_month,
        "by_membership_type": by_membership_type_out,
        "by_branch": by_branch_out,
        "monthly_activity": monthly_activity(db, branch),
        "recent_checkins": recent_checkins,
    }
