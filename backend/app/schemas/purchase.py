from datetime import datetime
from typing import Literal

from app.schemas.common import ORMModel

PaymentMethod = Literal["Cash", "KHQR", "Bank transfer", "Card"]


class PurchaseIn(ORMModel):
    member_id: int
    package: str
    promotion_id: int | None = None
    # Required unless the package is free.
    payment_method: PaymentMethod | None = None


class PurchaseOut(ORMModel):
    id: int
    invoice_no: str
    member_id: int | None
    member_name: str
    member_code: str
    package: str
    hours: int | None
    bonus_hours: int
    price: float
    payment_method: str | None
    promotion: str | None
    branch: str | None
    sold_by: str | None
    purchased_at: datetime
