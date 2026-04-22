import json

from sqlalchemy.orm import Session, joinedload

from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.recommendation import Recommendation
from backend.app.models.team import Team


def get_ai_team_of_the_week(db: Session) -> dict:
    """Get AI-predicted best XI using recommendation scores (1-4-4-2 formation)."""
    # Prefer the latest GW that actually has recommendations in the DB.
    latest_rec_gw_id = (
        db.query(Recommendation.gameweek_id)
        .order_by(Recommendation.gameweek_id.desc())
        .first()
    )
    if latest_rec_gw_id:
        current_gw = db.query(Gameweek).filter(Gameweek.id == latest_rec_gw_id[0]).first()
    else:
        current_gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()
        if not current_gw:
            current_gw = db.query(Gameweek).order_by(Gameweek.number.desc()).first()
    if not current_gw:
        return {"gameweek": 0, "team": []}

    formation = {"GK": 1, "DEF": 4, "MID": 4, "FWD": 2}
    team = []

    for pos, count in formation.items():
        top = (
            db.query(Recommendation)
            .options(joinedload(Recommendation.player).joinedload(Player.team))
            .join(Player, Recommendation.player_id == Player.id)
            .filter(
                Recommendation.gameweek_id == current_gw.id,
                Player.position == pos,
            )
            .order_by(Recommendation.recommendation_score.desc())
            .limit(count)
            .all()
        )

        for r in top:
            team.append({
                "player_id": r.player.id,
                "player_name": r.player.name,
                "team_name": r.player.team.name,
                "team_logo_url": r.player.team.logo_url,
                "photo_url": r.player.photo_url,
                "position": r.player.position,
                "price": r.player.price,
                "recommendation_score": round(r.recommendation_score, 2),
                "predicted_score": round(r.predicted_score, 2),
            })

    return {
        "gameweek": current_gw.number + 1,
        "team": team,
    }


def get_recommendations(
    db: Session,
    position: str | None = None,
    limit: int = 20,
) -> list[dict]:
    """Get top recommendations for the current gameweek."""
    latest_rec_gw_id = (
        db.query(Recommendation.gameweek_id)
        .order_by(Recommendation.gameweek_id.desc())
        .first()
    )
    if latest_rec_gw_id:
        current_gw = db.query(Gameweek).filter(Gameweek.id == latest_rec_gw_id[0]).first()
    else:
        current_gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()
        if not current_gw:
            current_gw = db.query(Gameweek).order_by(Gameweek.number.desc()).first()
    if not current_gw:
        return []

    query = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.player).joinedload(Player.team))
        .filter(Recommendation.gameweek_id == current_gw.id)
    )

    if position:
        query = query.join(Player, Recommendation.player_id == Player.id).filter(
            Player.position == position.upper()
        )

    query = query.order_by(Recommendation.recommendation_score.desc())
    results = query.limit(limit).all()

    return [
        {
            "player_id": r.player.id,
            "player_name": r.player.name,
            "team_name": r.player.team.name,
            "position": r.player.position,
            "price": r.player.price,
            "recommendation_score": round(r.recommendation_score, 2),
            "predicted_score": round(r.predicted_score, 2),
            "explanation": json.loads(r.explanation_json) if r.explanation_json else None,
            "gameweek": current_gw.number + 1,
        }
        for r in results
    ]
