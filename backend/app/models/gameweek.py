from datetime import date, datetime

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.database import Base


class Gameweek(Base):
    __tablename__ = "gameweeks"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[int] = mapped_column(unique=True)
    start_date: Mapped[date | None] = mapped_column(nullable=True)
    end_date: Mapped[date | None] = mapped_column(nullable=True)
    deadline_time: Mapped[str | None] = mapped_column(String(30), nullable=True)
    season: Mapped[str] = mapped_column(String(20), default="2025-2026")
    is_current: Mapped[bool] = mapped_column(default=False)
    is_next: Mapped[bool] = mapped_column(default=False)
    finished: Mapped[bool] = mapped_column(default=False)
    average_score: Mapped[int | None] = mapped_column(nullable=True)
    highest_score: Mapped[int | None] = mapped_column(nullable=True)

    fixtures: Mapped[list["Fixture"]] = relationship(back_populates="gameweek")
