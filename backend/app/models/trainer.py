from datetime import date

from sqlalchemy import Date, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.enums import TrainerStatus, str_enum


class Trainer(Base):
    __tablename__ = "trainers"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str | None] = mapped_column(String(40), default="")
    email: Mapped[str | None] = mapped_column(String(255), default="")
    specialty: Mapped[str | None] = mapped_column(String(120), default="")
    branch: Mapped[str | None] = mapped_column(String(120), default="")
    hire_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[TrainerStatus] = mapped_column(str_enum(TrainerStatus, 20), default=TrainerStatus.ACTIVE)
    photo_url: Mapped[str | None] = mapped_column(Text, default="")
    notes: Mapped[str | None] = mapped_column(Text, default="")
