from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.score import PlayerGameweekScore
from backend.app.schemas.team import AddPlayerRequest, UserTeamOut, UserTeamPlayerOut
from backend.app.services.team_service import (
    TeamError,
    add_player_to_team,
    get_or_create_team,
    remove_player_from_team,
    set_captain,
)

router = APIRouter(prefix="/api/team", tags=["Team"])


def _serialize_team(team, db=None) -> dict:
    """Convert a UserTeam ORM object into the response shape."""
    # Pre-fetch total_points for all squad players in one query
    pts_map = {}
    if db and team.players:
        pids = [tp.player_id for tp in team.players]
        rows = (
            db.query(
                PlayerGameweekScore.player_id,
                func.sum(PlayerGameweekScore.total_points).label("total"),
            )
            .filter(PlayerGameweekScore.player_id.in_(pids))
            .group_by(PlayerGameweekScore.player_id)
            .all()
        )
        pts_map = {r.player_id: int(r.total) for r in rows}

    return {
        "id": team.id,
        "name": team.name,
        "budget_remaining": round(team.budget_remaining, 1),
        "squad_size": len(team.players),
        "players": [
            {
                "player": {
                    "id": tp.player.id,
                    "name": tp.player.name,
                    "team": {
                        "id": tp.player.team.id,
                        "name": tp.player.team.name,
                        "short_name": tp.player.team.short_name,
                    },
                    "position": tp.player.position,
                    "detailed_position": tp.player.detailed_position,
                    "price": tp.player.price,
                    "is_available": tp.player.is_available,
                    "total_points": pts_map.get(tp.player_id),
                },
                "is_captain": tp.is_captain,
                "is_benched": tp.is_benched,
                "position_slot": tp.position_slot,
            }
            for tp in team.players
        ],
    }


@router.get("")
def get_team(db: Session = Depends(get_db)):
    team = get_or_create_team(db)
    return _serialize_team(team, db)


@router.post("/players")
def add_player(body: AddPlayerRequest, db: Session = Depends(get_db)):
    try:
        team = add_player_to_team(db, body.player_id)
    except TeamError as e:
        raise HTTPException(status_code=400, detail=e.message)
    return _serialize_team(team, db)


@router.delete("/players/{player_id}")
def remove_player(player_id: int, db: Session = Depends(get_db)):
    try:
        team = remove_player_from_team(db, player_id)
    except TeamError as e:
        raise HTTPException(status_code=400, detail=e.message)
    return _serialize_team(team, db)


@router.put("/captain/{player_id}")
def update_captain(player_id: int, db: Session = Depends(get_db)):
    try:
        team = set_captain(db, player_id)
    except TeamError as e:
        raise HTTPException(status_code=400, detail=e.message)
    return _serialize_team(team, db)
