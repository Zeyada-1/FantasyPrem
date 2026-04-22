from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.database import Base


class PlayerGameweekRawStats(Base):
    """Raw per-match statistics for a player in a given gameweek.

    Sourced from the official FPL API (fantasy.premierleague.com).
    The scoring engine reads from this table to compute weighted scores.
    """

    __tablename__ = "player_gameweek_raw_stats"

    id: Mapped[int] = mapped_column(primary_key=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"))
    gameweek_id: Mapped[int] = mapped_column(ForeignKey("gameweeks.id"))

    # Minutes
    minutes_played: Mapped[int] = mapped_column(default=0)
    starts: Mapped[int] = mapped_column(default=0)

    # Goal contribution
    goals: Mapped[int] = mapped_column(default=0)
    assists: Mapped[int] = mapped_column(default=0)
    xg: Mapped[float] = mapped_column(default=0.0)
    xa: Mapped[float] = mapped_column(default=0.0)
    xgi: Mapped[float] = mapped_column(default=0.0)  # expected goal involvements

    # Defending
    tackles: Mapped[int] = mapped_column(default=0)
    clearances_blocks_interceptions: Mapped[int] = mapped_column(default=0)
    recoveries: Mapped[int] = mapped_column(default=0)
    defensive_contribution: Mapped[int] = mapped_column(default=0)

    # ICT index (FPL's advanced metrics)
    influence: Mapped[float] = mapped_column(default=0.0)
    creativity: Mapped[float] = mapped_column(default=0.0)
    threat: Mapped[float] = mapped_column(default=0.0)
    ict_index: Mapped[float] = mapped_column(default=0.0)

    # Discipline (negative scoring)
    yellow_cards: Mapped[int] = mapped_column(default=0)
    red_cards: Mapped[int] = mapped_column(default=0)

    # Goalkeeping
    saves: Mapped[int] = mapped_column(default=0)
    clean_sheet: Mapped[bool] = mapped_column(default=False)
    goals_conceded: Mapped[int] = mapped_column(default=0)
    penalties_saved: Mapped[int] = mapped_column(default=0)
    xg_conceded: Mapped[float] = mapped_column(default=0.0)

    # Match context
    was_home: Mapped[bool] = mapped_column(default=True)
    opponent_team_id: Mapped[int | None] = mapped_column(nullable=True)

    # FPL's own scoring (for comparison)
    fpl_total_points: Mapped[int] = mapped_column(default=0)
    bps: Mapped[int] = mapped_column(default=0)  # bonus point system score
    bonus: Mapped[int] = mapped_column(default=0)

    player: Mapped["Player"] = relationship(back_populates="raw_stats")
    gameweek: Mapped["Gameweek"] = relationship()
