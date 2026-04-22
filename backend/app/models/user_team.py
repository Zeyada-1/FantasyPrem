from datetime import datetime

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.database import Base


class UserTeam(Base):
    __tablename__ = "user_teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), default="My Team")
    budget_remaining: Mapped[float] = mapped_column(default=100.0)
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    players: Mapped[list["UserTeamPlayer"]] = relationship(back_populates="user_team")


class UserTeamPlayer(Base):
    __tablename__ = "user_team_players"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_team_id: Mapped[int] = mapped_column(ForeignKey("user_teams.id"))
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"))
    is_captain: Mapped[bool] = mapped_column(default=False)
    is_benched: Mapped[bool] = mapped_column(default=False)
    position_slot: Mapped[int] = mapped_column(default=0)

    user_team: Mapped["UserTeam"] = relationship(back_populates="players")
    player: Mapped["Player"] = relationship()
