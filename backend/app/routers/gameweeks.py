"""Gameweek, fixture, and live data endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from backend.app.database import get_db
from backend.app.models.fixture import Fixture
from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.score import PlayerGameweekScore
from backend.app.models.team import Team
from backend.app.models.user_team import UserTeam, UserTeamPlayer

router = APIRouter(prefix="/api/gameweeks", tags=["Gameweeks"])


@router.get("/current")
def get_current_gameweek(db: Session = Depends(get_db)):
    """Get current and next gameweek info with deadlines."""
    current = db.query(Gameweek).filter(Gameweek.is_current == True).first()
    next_gw = db.query(Gameweek).filter(Gameweek.is_next == True).first()

    if not current:
        current = db.query(Gameweek).order_by(Gameweek.number.desc()).first()

    result = {
        "current": _serialize_gw(current) if current else None,
        "next": _serialize_gw(next_gw) if next_gw else None,
    }

    # Also return user's team points for the current GW
    if current:
        result["current"]["team_points"] = _calc_team_gw_points(db, current.id)

    return result


@router.get("/list")
def list_gameweeks(db: Session = Depends(get_db)):
    """List all gameweeks with basic info."""
    gws = db.query(Gameweek).order_by(Gameweek.number).all()
    return {
        "gameweeks": [_serialize_gw(gw) for gw in gws],
    }


@router.get("/{gw_number}/fixtures")
def get_gameweek_fixtures(gw_number: int, db: Session = Depends(get_db)):
    """Get all fixtures for a specific gameweek."""
    gw = db.query(Gameweek).filter(Gameweek.number == gw_number).first()
    if not gw:
        raise HTTPException(status_code=404, detail="Gameweek not found")

    fixtures = (
        db.query(Fixture)
        .options(
            joinedload(Fixture.home_team),
            joinedload(Fixture.away_team),
        )
        .filter(Fixture.gameweek_id == gw.id)
        .order_by(Fixture.kickoff_time)
        .all()
    )

    return {
        "gameweek": _serialize_gw(gw),
        "fixtures": [
            {
                "id": f.id,
                "home_team": {"id": f.home_team.id, "name": f.home_team.name, "short_name": f.home_team.short_name, "logo_url": f.home_team.logo_url},
                "away_team": {"id": f.away_team.id, "name": f.away_team.name, "short_name": f.away_team.short_name, "logo_url": f.away_team.logo_url},
                "home_score": f.home_score,
                "away_score": f.away_score,
                "played": f.played,
                "kickoff_time": f.kickoff_time,
            }
            for f in fixtures
        ],
    }


@router.get("/team-points")
def get_team_gameweek_points(
    gameweek: int = Query(None, description="Gameweek number (defaults to current)"),
    db: Session = Depends(get_db),
):
    """Calculate user's team total points for a given gameweek."""
    if gameweek:
        gw = db.query(Gameweek).filter(Gameweek.number == gameweek).first()
    else:
        gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()

    if not gw:
        raise HTTPException(status_code=404, detail="Gameweek not found")

    team = (
        db.query(UserTeam)
        .options(joinedload(UserTeam.players).joinedload(UserTeamPlayer.player))
        .first()
    )
    if not team or not team.players:
        return {
            "gameweek": gw.number,
            "total_points": 0,
            "players": [],
        }

    # Get each squad player's score for this GW
    player_scores = []
    total = 0
    for tp in team.players:
        score = (
            db.query(PlayerGameweekScore)
            .filter(
                PlayerGameweekScore.player_id == tp.player_id,
                PlayerGameweekScore.gameweek_id == gw.id,
            )
            .first()
        )
        pts = score.total_points if score else 0
        captain_pts = pts * 2 if tp.is_captain else pts
        total += captain_pts

        player_scores.append({
            "player_id": tp.player_id,
            "player_name": tp.player.name,
            "position": tp.player.position,
            "is_captain": tp.is_captain,
            "fpl_points": score.fpl_points if score else 0,
            "extra_points": score.extra_points if score else 0,
            "total_points": pts,
            "captain_adjusted": captain_pts,
        })

    return {
        "gameweek": gw.number,
        "total_points": total,
        "players": sorted(player_scores, key=lambda x: x["captain_adjusted"], reverse=True),
    }


@router.get("/player/{player_id}/upcoming")
def get_player_upcoming_fixtures(
    player_id: int,
    limit: int = Query(5, ge=1, le=10),
    db: Session = Depends(get_db),
):
    """Get upcoming fixtures for a specific player."""
    player = db.query(Player).filter(Player.id == player_id).first()
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")

    # Get upcoming (unplayed) fixtures for the player's team
    upcoming = (
        db.query(Fixture, Gameweek)
        .join(Gameweek, Fixture.gameweek_id == Gameweek.id)
        .options(joinedload(Fixture.home_team), joinedload(Fixture.away_team))
        .filter(
            Fixture.played == False,
            (Fixture.home_team_id == player.team_id) | (Fixture.away_team_id == player.team_id),
        )
        .order_by(Gameweek.number)
        .limit(limit)
        .all()
    )

    return {
        "player_id": player_id,
        "team_id": player.team_id,
        "fixtures": [
            {
                "gameweek": gw.number,
                "opponent": {
                    "id": f.away_team.id if f.home_team_id == player.team_id else f.home_team.id,
                    "name": f.away_team.name if f.home_team_id == player.team_id else f.home_team.name,
                    "short_name": f.away_team.short_name if f.home_team_id == player.team_id else f.home_team.short_name,
                },
                "is_home": f.home_team_id == player.team_id,
                "kickoff_time": f.kickoff_time,
            }
            for f, gw in upcoming
        ],
    }


@router.get("/player/{player_id}/form")
def get_player_form(player_id: int, db: Session = Depends(get_db)):
    """Get player's recent form (last 5 GW scores)."""
    recent = (
        db.query(PlayerGameweekScore, Gameweek.number)
        .join(Gameweek, PlayerGameweekScore.gameweek_id == Gameweek.id)
        .filter(PlayerGameweekScore.player_id == player_id)
        .order_by(Gameweek.number.desc())
        .limit(5)
        .all()
    )

    if not recent:
        return {"player_id": player_id, "form": [], "avg_form": 0}

    form = [
        {
            "gameweek": gw_num,
            "total_points": s.total_points,
            "fpl_points": s.fpl_points,
            "extra_points": s.extra_points,
        }
        for s, gw_num in recent
    ]
    avg = sum(f["total_points"] for f in form) / len(form)

    return {
        "player_id": player_id,
        "form": list(reversed(form)),
        "avg_form": round(avg, 1),
    }


def _serialize_gw(gw: Gameweek) -> dict:
    return {
        "number": gw.number,
        "deadline_time": gw.deadline_time,
        "is_current": gw.is_current,
        "is_next": gw.is_next,
        "finished": gw.finished,
        "average_score": gw.average_score,
        "highest_score": gw.highest_score,
    }


def _calc_team_gw_points(db: Session, gw_id: int) -> int | None:
    """Calculate user's team points for a specific GW."""
    team = (
        db.query(UserTeam)
        .options(joinedload(UserTeam.players))
        .first()
    )
    if not team or not team.players:
        return None

    total = 0
    for tp in team.players:
        score = (
            db.query(PlayerGameweekScore)
            .filter(
                PlayerGameweekScore.player_id == tp.player_id,
                PlayerGameweekScore.gameweek_id == gw_id,
            )
            .first()
        )
        if score:
            pts = score.total_points * 2 if tp.is_captain else score.total_points
            total += pts

    return total
