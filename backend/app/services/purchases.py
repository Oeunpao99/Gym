"""Selling packages: payment is taken at the desk, and the hours are usable straight away."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.member import Member
from app.models.membership_type import MembershipType
from app.models.purchase import Purchase
from app.services.promotions import (
    increment_promotion_usage,
    load_valid_promotion,
    promo_bonus_hours,
    promotion_display_name,
)


def sell_package(
    db: Session,
    member: Member,
    package_name: str,
    promotion_id: int | None,
    payment_method: str | None,
    sold_by: str,
) -> Purchase:
    """Record the sale and add the hours to the member. The caller commits.

    `member` must be new or locked, so that a check-out at the same moment is not lost.
    """
    package = db.query(MembershipType).filter(MembershipType.name == package_name).first()
    if not package:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Package not found")
    promo = load_valid_promotion(db, promotion_id, package.name)
    bonus = promo_bonus_hours(promo) if promo else 0
    price = promo.package_price if promo and promo.package_price is not None else package.price
    if price > 0 and not payment_method:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Choose how the member paid")

    if package.hours is None:
        member.minutes_left = None
    else:
        # A negative balance is time already used, so it is settled from the new hours.
        member.minutes_left = (member.minutes_left or 0) + (package.hours + bonus) * 60
    member.membership_type = package.name
    if promo:
        member.promotion_id = promo.id
        member.promotion_applied = promotion_display_name(promo)
        increment_promotion_usage(db, promo)

    purchase = Purchase(
        member_id=member.id,
        member_name=member.name,
        member_code=member.member_code,
        package=package.name,
        hours=package.hours,
        bonus_hours=bonus,
        price=price,
        payment_method=payment_method if price > 0 else None,
        promotion=promotion_display_name(promo) if promo else None,
        branch=member.branch,
        sold_by=sold_by,
        purchased_at=datetime.now(timezone.utc),
    )
    db.add(purchase)
    return purchase
