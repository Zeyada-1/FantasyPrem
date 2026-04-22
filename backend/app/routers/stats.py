"""Player stat rankings endpoints (top scorers, top assists, etc.)."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import Integer, func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.player import Player
from backend.app.models.stats import PlayerGameweekRawStats
from backend.app.models.team import Team

router = APIRouter(prefix="/api/stats", tags=["Stats"])

# Map of allowed stat names to their column + aggregation
ALLOWED_STATS = {
    "goals": PlayerGameweekRawStats.goals,
    "assists": PlayerGameweekRawStats.assists,
    "clean_sheet": PlayerGameweekRawStats.clean_sheet,
    "saves": PlayerGameweekRawStats.saves,
    "recoveries": PlayerGameweekRawStats.recoveries,
    "tackles": PlayerGameweekRawStats.tackles,
    "creativity": PlayerGameweekRawStats.creativity,
    "threat": PlayerGameweekRawStats.threat,
    "minutes_played": PlayerGameweekRawStats.minutes_played,
    "bps": PlayerGameweekRawStats.bps,
    "yellow_cards": PlayerGameweekRawStats.yellow_cards,
    "red_cards": PlayerGameweekRawStats.red_cards,
}


@router.get("/top")
def top_stats(
    stat: str = Query(..., description="Stat to rank by"),
    position: str | None = Query(None, description="Filter by position"),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """Get top players ranked by a specific stat (season total)."""
    if stat not in ALLOWED_STATS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid stat '{stat}'. Allowed: {', '.join(ALLOWED_STATS.keys())}",
        )

    col = ALLOWED_STATS[stat]

    # clean_sheet is boolean — cast to int before summing
    if stat == "clean_sheet":
        agg_col = func.sum(func.cast(col, Integer)).label("stat_value")
    else:
        agg_col = func.sum(col).label("stat_value")

    query = (
        db.query(
            Player.id,
            Player.name,
            Player.position,
            Player.photo_url,
            Team.name.label("team_name"),
            Team.short_name.label("team_short_name"),
            Team.logo_url.label("team_logo_url"),
            agg_col,
        )
        .join(PlayerGameweekRawStats, Player.id == PlayerGameweekRawStats.player_id)
        .join(Team, Player.team_id == Team.id)
        .group_by(Player.id, Player.name, Player.position, Player.photo_url,
                  Team.name, Team.short_name, Team.logo_url)
    )

    if position:
        query = query.filter(Player.position == position.upper())

    query = query.order_by(func.sum(col).desc())
    results = query.limit(limit).all()

    return [
        {
            "player_id": r.id,
            "player_name": r.name,
            "position": r.position,
            "photo_url": r.photo_url,
            "team_name": r.team_name,
            "team_short_name": r.team_short_name,
            "team_logo_url": r.team_logo_url,
            "stat_value": round(float(r.stat_value), 1) if r.stat_value else 0,
        }
        for r in results
    ]
