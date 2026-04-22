from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas.player import PlayerListOut, PlayerOut
from backend.app.services.player_service import get_player_by_id, get_players

router = APIRouter(prefix="/api/players", tags=["Players"])


@router.get("", response_model=PlayerListOut)
def list_players(
    position: str | None = Query(None, description="Filter by position: GK, DEF, MID, FWD"),
    team_id: int | None = Query(None, description="Filter by team ID"),
    search: str | None = Query(None, description="Search player name"),
    sort_by: str = Query("name", description="Sort by: name, price, position"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    players, total = get_players(
        db,
        position=position,
        team_id=team_id,
        search=search,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
    )
    return PlayerListOut(
        players=[PlayerOut.model_validate(p) for p in players],
        total=total,
    )


@router.get("/{player_id}", response_model=PlayerOut)
def get_player(player_id: int, db: Session = Depends(get_db)):
    player = get_player_by_id(db, player_id)
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return PlayerOut.model_validate(player)
