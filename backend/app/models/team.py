from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.database import Base


class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    short_name: Mapped[str] = mapped_column(String(10))
    league: Mapped[str] = mapped_column(String(50))
    logo_url: Mapped[str | None] = mapped_column(String(255), nullable=True)

    players: Mapped[list["Player"]] = relationship(back_populates="team")
