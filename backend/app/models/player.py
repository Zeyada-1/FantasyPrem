from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.database import Base


class Player(Base):
    __tablename__ = "players"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"))
    position: Mapped[str] = mapped_column(String(3))  # GK, DEF, MID, FWD
    detailed_position: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # e.g. "Defensive Midfielder"
    price: Mapped[float] = mapped_column(default=5.0)
    photo_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_available: Mapped[bool] = mapped_column(default=True)
    status: Mapped[str] = mapped_column(String(3), default="a")  # a/d/i/s/u/n
    news: Mapped[str | None] = mapped_column(Text, nullable=True)
    chance_of_playing: Mapped[int | None] = mapped_column(nullable=True)  # 0-100

    team: Mapped["Team"] = relationship(back_populates="players")
    raw_stats: Mapped[list["PlayerGameweekRawStats"]] = relationship(
        back_populates="player"
    )
    scores: Mapped[list["PlayerGameweekScore"]] = relationship(
        back_populates="player"
    )
