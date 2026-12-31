from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Purchase(Base):
    """One package sold to a member, which is also its invoice.

    Name, hours and price are copied so later edits don't rewrite history.
    """

    __tablename__ = "purchases"

    id: Mapped[int] = mapped_column(primary_key=True)
    # The sale is kept when the member is deleted, so income totals never change.
    member_id: Mapped[int | None] = mapped_column(
        ForeignKey("members.id", ondelete="SET NULL"), nullable=True, index=True
    )
    member_name: Mapped[str] = mapped_column(String(120))
    member_code: Mapped[str] = mapped_column(String(20))
    package: Mapped[str] = mapped_column(String(40))
    # Null means the package was unlimited.
    hours: Mapped[int | None] = mapped_column(nullable=True)
    bonus_hours: Mapped[int] = mapped_column(default=0)
    price: Mapped[float] = mapped_column(Numeric(10, 2))
    # Cash, KHQR, Bank transfer or Card. Null for free packages and sales made before this was recorded.
    payment_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    promotion: Mapped[str | None] = mapped_column(String(200), nullable=True)
    branch: Mapped[str | None] = mapped_column(String(120), default="")
    sold_by: Mapped[str | None] = mapped_column(String(120), default="")
    purchased_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)

    @property
    def invoice_no(self) -> str:
        return f"INV-{self.id:05d}"
