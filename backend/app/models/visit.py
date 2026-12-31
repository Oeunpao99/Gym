from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.member import Member


class Visit(Base):
    """One stay at the gym, from check-in to check-out. Open while checked_out_at is null."""

    __tablename__ = "visits"
    __table_args__ = (
        # The database itself guarantees a member is never checked in twice at once.
        Index(
            "uq_visits_one_open_per_member",
            "member_id",
            unique=True,
            postgresql_where=text("checked_out_at IS NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    member_id: Mapped[int] = mapped_column(ForeignKey("members.id", ondelete="CASCADE"), index=True)
    # Copied at check-in, so changing trainer later does not move the hours already trained.
    trainer_id: Mapped[int | None] = mapped_column(
        ForeignKey("trainers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    branch: Mapped[str | None] = mapped_column(String(120), default="")
    checked_in_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    checked_out_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    minutes_used: Mapped[int | None] = mapped_column(nullable=True)

    member: Mapped[Member] = relationship()
