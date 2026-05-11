import json
from pathlib import Path

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas.recommendation import RecommendationListOut
from backend.app.services.recommendation_service import (
    get_ai_team_of_the_week,
    get_recommendations,
)

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])

# Backtest aggregates from backtest_comprehensive.csv (24-window walk-forward).
# Hardcoded to avoid re-running the 5-minute backtest on every request; refresh
# manually if the model is retrained on materially different data.
_BACKTEST_AGGREGATES = {
    "windows_evaluated": 24,
    "top15_lift_pct": 68.2,
    "hit_rate_ge_4": 0.556,
    "hit_rate_ge_10": 0.169,
    "pooled_pearson_r": 0.320,
}

_MODEL_REPORT_PATH = Path(__file__).resolve().parents[3] / "backend" / "ml" / "models" / "report.json"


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


@router.get("/model-info")
def model_info():
    """Return model training metrics and backtest aggregates for UI transparency."""
    try:
        report = json.loads(_MODEL_REPORT_PATH.read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        report = {}
    return {
        "training": {
            "mae": report.get("mae"),
            "rmse": report.get("rmse"),
            "r2": report.get("r2"),
            "samples_trained": report.get("samples_trained"),
            "samples_tested": report.get("samples_tested"),
        },
        "backtest": _BACKTEST_AGGREGATES,
        "top_features": report.get("top_features", [])[:5],
    }
