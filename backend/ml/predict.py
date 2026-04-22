"""Generate predictions for players using the trained model.

For each player, computes features from their most recent gameweek data
and predicts their next gameweek score. Also extracts the top contributing
features as an explanation.
"""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from backend.ml.features import FEATURE_COLS, FEATURE_NAMES, build_feature_matrix

MODEL_PATH = Path(__file__).parent / "models" / "model.joblib"


def load_model():
    """Load the trained model from disk."""
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model not found at {MODEL_PATH}. Run `python -m backend.ml.train` first."
        )
    return joblib.load(MODEL_PATH)


def get_latest_features(db: Session) -> pd.DataFrame:
    """Get the most recent feature row per player (latest gameweek with data)."""
    df = build_feature_matrix(db)
    if df.empty:
        return pd.DataFrame()

    # For each player, take the row with the highest gw_number
    # (this is the latest gameweek where we have rolling features computed)
    latest = df.loc[df.groupby("player_id")["gw_number"].idxmax()]
    return latest.reset_index(drop=True)


def predict_scores(db: Session) -> list[dict]:
    """Predict next-gameweek scores for all players.

    Returns a list of dicts with player_id, predicted_score, and explanation.
    """
    model = load_model()
    latest = get_latest_features(db)

    if latest.empty:
        return []

    X = latest[FEATURE_COLS].fillna(0)
    predictions = model.predict(X)

    # Get per-sample feature contributions using tree structure
    # Approximate with feature_value * global_importance
    global_importances = dict(zip(FEATURE_COLS, model.feature_importances_))

    results = []
    for i, row in latest.iterrows():
        pred_score = float(predictions[latest.index.get_loc(i)])

        # Build explanation: top 3 contributing features for this player
        contributions = {}
        for feat in FEATURE_COLS:
            val = float(row[feat]) if not pd.isna(row[feat]) else 0
            importance = global_importances[feat]
            contributions[feat] = val * importance

        sorted_contribs = sorted(contributions.items(), key=lambda x: abs(x[1]), reverse=True)
        top3 = sorted_contribs[:3]

        # Build readable explanation — deduplicate base concepts
        seen_bases = set()
        readable_parts = []
        for feat, _ in top3:
            readable = FEATURE_NAMES.get(feat)
            if not readable:
                continue
            # Deduplicate: "Minutes (recent)" and "Minutes (5-game)" → just "Strong minutes"
            base = readable.split(" (")[0]
            if base in seen_bases:
                continue
            seen_bases.add(base)
            readable_parts.append(readable)

        if not readable_parts:
            readable_parts = ["Recent form"]

        explanation = {
            "top_factors": [
                {
                    "feature": feat,
                    "readable_name": FEATURE_NAMES.get(feat, feat.replace("_", " ").title()),
                    "value": round(float(row[feat]) if not pd.isna(row[feat]) else 0, 2),
                    "importance": round(global_importances[feat], 4),
                }
                for feat, _ in top3
            ],
            "summary": ", ".join(readable_parts),
        }

        results.append({
            "player_id": int(row["player_id"]),
            "predicted_score": round(pred_score, 2),
            "explanation_json": json.dumps(explanation),
        })

    return results
