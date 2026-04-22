from pydantic import BaseModel


class ScoreBreakdownOut(BaseModel):
    """Secondary performance analysis scores (for radar chart)."""
    total_score: float
    goal_contribution_score: float
    passing_score: float
    defending_score: float
    possession_score: float
    pressing_score: float
    discipline_score: float
    goalkeeping_score: float

    class Config:
        from_attributes = True


class LeaderboardEntry(BaseModel):
    player_id: int
    player_name: str
    team_name: str
    position: str
    total_points: int
    avg_points: float
    games_played: int


class LeaderboardOut(BaseModel):
    entries: list[LeaderboardEntry]
    total: int


class GameweekScoreOut(BaseModel):
    gameweek_number: int
    fpl_points: int
    extra_points: int
    total_points: int
    # Secondary analysis score (0-10)
    total_score: float


class PlayerScoreDetailOut(BaseModel):
    player_id: int
    player_name: str
    team_name: str
    position: str
    games_played: int
    total_points: int
    avg_points_per_gw: float
    average: ScoreBreakdownOut
    history: list[GameweekScoreOut]
