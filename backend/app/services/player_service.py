import json

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.score import PlayerGameweekScore
from backend.app.models.team import Team


def get_players(
    db: Session,
    position: str | None = None,
    team_id: int | None = None,
    search: str | None = None,
    sort_by: str = "name",
    limit: int = 50,
    offset: int = 0,
) -> tuple[list, int]:
    """Get players with optional filtering, sorting, and pagination."""
    pts_subq = (
        db.query(
            PlayerGameweekScore.player_id,
            func.sum(PlayerGameweekScore.total_points).label("total_points"),
            func.avg(PlayerGameweekScore.total_points).label("avg_points"),
        )
        .group_by(PlayerGameweekScore.player_id)
        .subquery()
    )

    query = (
        db.query(Player, pts_subq.c.total_points, pts_subq.c.avg_points)
        .options(joinedload(Player.team))
        .outerjoin(pts_subq, Player.id == pts_subq.c.player_id)
    )

    if position:
        query = query.filter(Player.position == position.upper())
    if team_id:
        query = query.filter(Player.team_id == team_id)
    if search:
        query = query.filter(Player.name.ilike(f"%{search}%"))

    total = query.count()

    if sort_by == "price":
        query = query.order_by(Player.price.desc())
    elif sort_by == "position":
        query = query.order_by(Player.position)
    elif sort_by == "score":
        query = query.order_by(func.coalesce(pts_subq.c.total_points, 0).desc())
    else:
        query = query.order_by(Player.name)

    rows = query.offset(offset).limit(limit).all()

    result = []
    for player, total_points, avg_points in rows:
        player.total_points = int(total_points) if total_points is not None else None
        player.avg_points = round(float(avg_points), 1) if avg_points is not None else None
        result.append(player)

    return result, total


def get_player_by_id(db: Session, player_id: int) -> Player | None:
    """Get a single player by ID with their team loaded."""
    return (
        db.query(Player)
        .options(joinedload(Player.team))
        .filter(Player.id == player_id)
        .first()
    )


def get_leaderboard(
    db: Session,
    position: str | None = None,
    limit: int = 50,
) -> list[dict]:
    """Get the scoring leaderboard — top players by total season points."""
    query = (
        db.query(
            Player.id,
            Player.name,
            Player.position,
            Team.name.label("team_name"),
            func.sum(PlayerGameweekScore.total_points).label("total_points"),
            func.avg(PlayerGameweekScore.total_points).label("avg_points"),
            func.count(PlayerGameweekScore.id).label("games_played"),
        )
        .join(PlayerGameweekScore, Player.id == PlayerGameweekScore.player_id)
        .join(Team, Player.team_id == Team.id)
        .group_by(Player.id, Player.name, Player.position, Team.name)
    )

    if position:
        query = query.filter(Player.position == position.upper())

    query = query.order_by(func.sum(PlayerGameweekScore.total_points).desc())
    results = query.limit(limit).all()

    return [
        {
            "player_id": r.id,
            "player_name": r.name,
            "team_name": r.team_name,
            "position": r.position,
            "total_points": int(r.total_points),
            "avg_points": round(float(r.avg_points), 1),
            "games_played": r.games_played,
        }
        for r in results
    ]


def get_player_scores(db: Session, player_id: int) -> dict | None:
    """Get a player's points breakdown and per-gameweek history."""
    player = (
        db.query(Player)
        .options(joinedload(Player.team))
        .filter(Player.id == player_id)
        .first()
    )
    if not player:
        return None

    # Aggregates
    agg = db.query(
        func.sum(PlayerGameweekScore.total_points).label("total_points"),
        func.avg(PlayerGameweekScore.total_points).label("avg_points"),
        func.avg(PlayerGameweekScore.total_score).label("total_score"),
        func.avg(PlayerGameweekScore.goal_contribution_score).label("goal_contribution_score"),
        func.avg(PlayerGameweekScore.passing_score).label("passing_score"),
        func.avg(PlayerGameweekScore.defending_score).label("defending_score"),
        func.avg(PlayerGameweekScore.possession_score).label("possession_score"),
        func.avg(PlayerGameweekScore.pressing_score).label("pressing_score"),
        func.avg(PlayerGameweekScore.discipline_score).label("discipline_score"),
        func.avg(PlayerGameweekScore.goalkeeping_score).label("goalkeeping_score"),
        func.count(PlayerGameweekScore.id).label("games"),
    ).filter(
        PlayerGameweekScore.player_id == player_id,
    ).first()

    if not agg or agg.games == 0:
        return None

    # Per-gameweek history
    history = (
        db.query(
            Gameweek.number.label("gameweek_number"),
            PlayerGameweekScore.fpl_points,
            PlayerGameweekScore.extra_points,
            PlayerGameweekScore.total_points,
            PlayerGameweekScore.total_score,
            PlayerGameweekScore.extra_breakdown,
        )
        .join(Gameweek, PlayerGameweekScore.gameweek_id == Gameweek.id)
        .filter(PlayerGameweekScore.player_id == player_id)
        .order_by(Gameweek.number)
        .all()
    )

    return {
        "player_id": player.id,
        "player_name": player.name,
        "team_name": player.team.name,
        "position": player.position,
        "games_played": agg.games,
        "total_points": int(agg.total_points),
        "avg_points_per_gw": round(float(agg.avg_points), 1),
        "average": {
            "total_score": round(float(agg.total_score), 2),
            "goal_contribution_score": round(float(agg.goal_contribution_score), 2),
            "passing_score": round(float(agg.passing_score), 2),
            "defending_score": round(float(agg.defending_score), 2),
            "possession_score": round(float(agg.possession_score), 2),
            "pressing_score": round(float(agg.pressing_score), 2),
            "discipline_score": round(float(agg.discipline_score), 2),
            "goalkeeping_score": round(float(agg.goalkeeping_score), 2),
        },
        "history": [
            {
                "gameweek_number": h.gameweek_number,
                "fpl_points": h.fpl_points,
                "extra_points": h.extra_points,
                "total_points": h.total_points,
                "total_score": round(float(h.total_score), 2),
                "extra_breakdown": json.loads(h.extra_breakdown) if h.extra_breakdown else [],
            }
            for h in history
        ],
    }


def get_team_of_the_week(db: Session, gameweek: int) -> list[dict] | None:
    """Get the best XI for a given gameweek by total_points.

    Formation: 1 GK, 4 DEF, 4 MID, 2 FWD = 11 players.
    """
    gw = db.query(Gameweek).filter(Gameweek.number == gameweek).first()
    if not gw:
        return None

    formation = {"GK": 1, "DEF": 4, "MID": 4, "FWD": 2}
    team = []

    for pos, count in formation.items():
        top = (
            db.query(
                Player.id,
                Player.name,
                Player.position,
                Player.photo_url,
                Team.name.label("team_name"),
                Team.logo_url.label("team_logo_url"),
                PlayerGameweekScore.fpl_points,
                PlayerGameweekScore.extra_points,
                PlayerGameweekScore.total_points,
            )
            .join(PlayerGameweekScore, Player.id == PlayerGameweekScore.player_id)
            .join(Team, Player.team_id == Team.id)
            .filter(
                PlayerGameweekScore.gameweek_id == gw.id,
                Player.position == pos,
            )
            .order_by(PlayerGameweekScore.total_points.desc())
            .limit(count)
            .all()
        )

        for r in top:
            team.append({
                "player_id": r.id,
                "player_name": r.name,
                "team_name": r.team_name,
                "team_logo_url": r.team_logo_url,
                "photo_url": r.photo_url,
                "position": r.position,
                "fpl_points": r.fpl_points,
                "extra_points": r.extra_points,
                "total_points": r.total_points,
            })

    return team
