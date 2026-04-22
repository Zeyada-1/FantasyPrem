from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas.score import (
    LeaderboardEntry,
    LeaderboardOut,
    PlayerScoreDetailOut,
)
from backend.app.services.player_service import (
    get_leaderboard,
    get_player_scores,
    get_team_of_the_week,
)

router = APIRouter(prefix="/api/scores", tags=["Scores"])


@router.get("/leaderboard", response_model=LeaderboardOut)
def leaderboard(
    position: str | None = Query(None, description="Filter by position"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    entries = get_leaderboard(db, position=position, limit=limit)
    return LeaderboardOut(
        entries=[LeaderboardEntry(**e) for e in entries],
        total=len(entries),
    )


@router.get("/player/{player_id}", response_model=PlayerScoreDetailOut)
def player_scores(player_id: int, db: Session = Depends(get_db)):
    result = get_player_scores(db, player_id)
    if not result:
        raise HTTPException(status_code=404, detail="No scores found for this player")
    return result


@router.get("/team-of-the-week")
def team_of_the_week(
    gameweek: int = Query(..., ge=1, description="Gameweek number"),
    db: Session = Depends(get_db),
):
    team = get_team_of_the_week(db, gameweek)
    if team is None:
        raise HTTPException(status_code=404, detail="Gameweek not found")
    return {"gameweek": gameweek, "team": team}
