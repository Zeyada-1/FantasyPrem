from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas.recommendation import RecommendationListOut
from backend.app.services.recommendation_service import (
    get_ai_team_of_the_week,
    get_recommendations,
)

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])


@router.get("", response_model=RecommendationListOut)
def recommendations(
    position: str | None = Query(None, description="Filter by position (GK, DEF, MID, FWD)"),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    results = get_recommendations(db, position=position, limit=limit)
    gameweek = results[0]["gameweek"] if results else 0
    return RecommendationListOut(
        recommendations=results,
        total=len(results),
        gameweek=gameweek,
    )


@router.get("/team-of-the-week")
def ai_team_of_the_week(db: Session = Depends(get_db)):
    """Get AI-predicted Team of the Week using recommendation scores."""
    result = get_ai_team_of_the_week(db)
    return result
