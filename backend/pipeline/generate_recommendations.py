"""Generate player recommendations using a two-layer approach.

Layer 1: Rule-based scoring (form, season average, fixture difficulty, value)
Layer 2: ML prediction from trained Random Forest model
Final score: 0.4 * rule_based + 0.6 * ml_predicted

Usage:
    PYTHONPATH=. python -m backend.pipeline.generate_recommendations
"""

import sys
import json

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.database import SessionLocal
from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.recommendation import Recommendation
from backend.app.models.score import PlayerGameweekScore
from backend.app.models.team import Team
from backend.ml.features import compute_opponent_strength
from backend.ml.predict import predict_scores

sys.stdout.reconfigure(encoding="utf-8")

# Layer 1 weights
W_FORM = 0.35
W_SEASON_AVG = 0.25
W_FIXTURE = 0.20
W_VALUE = 0.20


def compute_rule_based_scores(db: Session) -> dict[int, float]:
    """Layer 1: Rule-based recommendation scores.

    For each player, combines:
    - Recent form (avg of last 3 GWs)
    - Season average score
    - Fixture difficulty (opponent defensive weakness)
    - Value ratio (score per million)
    """
    # Get current gameweek
    current_gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()
    if not current_gw:
        current_gw = db.query(Gameweek).order_by(Gameweek.number.desc()).first()

    # Recent 3-game form
    recent_gw_ids = [
        g.id
        for g in db.query(Gameweek)
        .filter(Gameweek.number <= current_gw.number)
        .order_by(Gameweek.number.desc())
        .limit(3)
        .all()
    ]

    form_query = (
        db.query(
            PlayerGameweekScore.player_id,
            func.avg(PlayerGameweekScore.total_points).label("form"),
        )
        .filter(PlayerGameweekScore.gameweek_id.in_(recent_gw_ids))
        .group_by(PlayerGameweekScore.player_id)
        .all()
    )
    form = {r.player_id: float(r.form) for r in form_query}

    # Season average
    season_query = (
        db.query(
            PlayerGameweekScore.player_id,
            func.avg(PlayerGameweekScore.total_points).label("season_avg"),
        )
        .group_by(PlayerGameweekScore.player_id)
        .all()
    )
    season_avg = {r.player_id: float(r.season_avg) for r in season_query}

    # Opponent strength (lower = easier fixture for attacker)
    opponent_strength = compute_opponent_strength(db)

    # Player info
    players = db.query(Player).filter(Player.is_available == True).all()

    scores = {}
    for player in players:
        p_form = form.get(player.id, 0)
        p_season = season_avg.get(player.id, 0)
        p_price = max(player.price, 0.1)
        p_value = p_season / p_price

        # Fixture difficulty: higher opponent_strength means they concede more → easier fixture
        opp_strength = opponent_strength.get(player.team_id, 1.5)
        # Normalize to 0-10 scale (avg ~1.5 goals conceded, max ~3)
        fixture_score = min(opp_strength / 3.0 * 10, 10)

        rule_score = (
            W_FORM * p_form
            + W_SEASON_AVG * p_season
            + W_FIXTURE * fixture_score
            + W_VALUE * min(p_value * 2, 10)  # cap value contribution
        )
        scores[player.id] = round(rule_score, 2)

    return scores


def generate_recommendations():
    """Main pipeline: combine Layer 1 + Layer 2, store results."""
    print("=" * 60)
    print("  Generating Player Recommendations")
    print("=" * 60)

    db = SessionLocal()

    # Get current gameweek
    current_gw = db.query(Gameweek).filter(Gameweek.is_current == True).first()
    if not current_gw:
        current_gw = db.query(Gameweek).order_by(Gameweek.number.desc()).first()
    print(f"\nTarget: Gameweek {current_gw.number + 1}")

    # Layer 1: Rule-based
    print("\n[1/3] Computing rule-based scores (Layer 1)...")
    rule_scores = compute_rule_based_scores(db)
    print(f"      {len(rule_scores)} players scored")

    # Layer 2: ML predictions
    print("\n[2/3] Generating ML predictions (Layer 2)...")
    ml_predictions = predict_scores(db)
    ml_scores = {p["player_id"]: p for p in ml_predictions}
    print(f"      {len(ml_scores)} predictions generated")

    # Combine: 0.4 * rule + 0.6 * ml
    print("\n[3/3] Combining layers and storing recommendations...")
    combined = []
    for player_id, rule_score in rule_scores.items():
        ml_data = ml_scores.get(player_id)
        if ml_data:
            ml_pred = ml_data["predicted_score"]
            explanation_json = ml_data["explanation_json"]
        else:
            ml_pred = rule_score  # fallback to rule-based if no ML prediction
            explanation_json = json.dumps({
                "top_factors": [],
                "summary": "Rule-based recommendation (insufficient data for ML prediction)",
            })

        final_score = 0.4 * rule_score + 0.6 * ml_pred

        combined.append({
            "player_id": player_id,
            "recommendation_score": round(final_score, 2),
            "predicted_score": round(ml_pred, 2),
            "explanation_json": explanation_json,
        })

    # Sort by recommendation score
    combined.sort(key=lambda x: x["recommendation_score"], reverse=True)

    # Clear old recommendations for this gameweek and store new ones
    db.query(Recommendation).filter(
        Recommendation.gameweek_id == current_gw.id
    ).delete()

    for rec in combined:
        db.add(Recommendation(
            player_id=rec["player_id"],
            gameweek_id=current_gw.id,
            recommendation_score=rec["recommendation_score"],
            predicted_score=rec["predicted_score"],
            explanation_json=rec["explanation_json"],
        ))

    db.commit()

    # Print top 20
    print(f"\n      Stored {len(combined)} recommendations")
    print(f"\n{'='*60}")
    print(f"  Top 20 Recommended Players")
    print(f"{'='*60}")

    top20_ids = [c["player_id"] for c in combined[:20]]
    players = {
        p.id: p
        for p in db.query(Player).filter(Player.id.in_(top20_ids)).all()
    }

    for i, rec in enumerate(combined[:20], 1):
        p = players.get(rec["player_id"])
        if p:
            name = p.name[:25].ljust(25)
            pos = p.position.ljust(3)
            print(
                f"  {i:>2}. {name} {pos}  "
                f"Score: {rec['recommendation_score']:.2f}  "
                f"(Rule: {rule_scores.get(rec['player_id'], 0):.2f} | "
                f"ML: {rec['predicted_score']:.2f})"
            )

    db.close()
    print("\nDone!")


if __name__ == "__main__":
    generate_recommendations()
