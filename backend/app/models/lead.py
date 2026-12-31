import re
from datetime import datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.member import Member


class Lead(Base):
    """Someone who chatted with the Telegram bot and may become a member."""

    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(primary_key=True)
    telegram_chat_id: Mapped[int] = mapped_column(BigInteger, unique=True)
    telegram_username: Mapped[str | None] = mapped_column(String(64), nullable=True)
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    # Copied from Telegram as a data URL: Telegram's own link would reveal the bot token.
    photo_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    bio: Mapped[str | None] = mapped_column(String(255), nullable=True)
    profile_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    language: Mapped[str] = mapped_column(String(2), default="en")

    # The next question to answer: language, goal, start, package, phone, then done.
    bot_step: Mapped[str] = mapped_column(String(20), default="language")
    goal: Mapped[str | None] = mapped_column(String(200), nullable=True)
    start_when: Mapped[str | None] = mapped_column(String(20), nullable=True)
    package: Mapped[str | None] = mapped_column(String(40), nullable=True)

    # New, Contacted, Customer or Lost.
    stage: Mapped[str] = mapped_column(String(20), default="New")
    needs_reply: Mapped[bool] = mapped_column(default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    member_id: Mapped[int | None] = mapped_column(ForeignKey("members.id", ondelete="SET NULL"), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    contacted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    converted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    member: Mapped[Member | None] = relationship()
    messages: Mapped[list["LeadMessage"]] = relationship(
        order_by="LeadMessage.id", cascade="all, delete-orphan", passive_deletes=True
    )

    @property
    def telegram_link(self) -> str:
        """Opens a direct chat with this person, by the most reliable way available."""
        if self.telegram_username:
            return f"https://t.me/{self.telegram_username}"
        digits = re.sub(r"\D", "", self.phone or "")
        if digits:
            # Numbers typed without a country code are Cambodian.
            return f"https://t.me/+{'855' + digits[1:] if digits.startswith('0') else digits}"
        return f"tg://user?id={self.telegram_chat_id}"

    @property
    def rating(self) -> str:
        """How likely they are to buy, from their answers."""
        if self.bot_step != "done":
            return "Unfinished"
        if self.start_when == "This week" and self.phone:
            return "Hot"
        if self.start_when in ("This week", "This month"):
            return "Warm"
        return "Cold"


class LeadMessage(Base):
    __tablename__ = "lead_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    # lead, bot or staff.
    sender: Mapped[str] = mapped_column(String(10))
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
