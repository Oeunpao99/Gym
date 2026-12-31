from datetime import date

from pydantic import Field

from app.schemas.common import ORMModel


class PromotionIn(ORMModel):
    promotion_code: str | None = None
    promotion_name: str
    extra_duration_value: int = Field(0, ge=0)
    extra_duration_unit: str = "hours"
    package_price: float | None = Field(None, ge=0)
    applicable_membership_type: str | None = ""
    usage_limit: int = 0
    used_count: int = 0
    status: str = "Active"
    start_date: date | None = None
    end_date: date | None = None


class PromotionOut(PromotionIn):
    id: int
