from typing import Any

from pydantic import BaseModel


class RecommendationOut(BaseModel):
    player_id: int
    player_name: str
    team_name: str
    position: str
    price: float
    recommendation_score: float
    predicted_score: float
    explanation: Any | None
    gameweek: int

    class Config:
        from_attributes = True


class RecommendationListOut(BaseModel):
    recommendations: list[RecommendationOut]
    total: int
    gameweek: int
