"""Train the Random Forest prediction model.

Uses walk-forward validation: train on GW 1..N, predict GW N+1, slide forward.
Saves the final model and reports MAE, RMSE, R².

Usage:
    PYTHONPATH=. python -m backend.ml.train
"""

import sys
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from backend.app.database import SessionLocal
from backend.ml.features import FEATURE_COLS, FEATURE_NAMES, build_feature_matrix

sys.stdout.reconfigure(encoding="utf-8")

MODEL_DIR = Path(__file__).parent / "models"
MODEL_DIR.mkdir(exist_ok=True)
MODEL_PATH = MODEL_DIR / "model.joblib"
REPORT_PATH = MODEL_DIR / "report.json"


def walk_forward_validate(df: pd.DataFrame, min_train_gws: int = 10):
    """Walk-forward validation across gameweeks.

    Train on GW 1..N, test on GW N+1, slide forward.
    Returns predictions vs actuals for the test set.
    """
    gw_numbers = sorted(df["gw_number"].unique())
    all_preds = []
    all_actuals = []
    all_gws = []

    print(f"Walk-forward validation across {len(gw_numbers)} gameweeks...")
    print(f"Min training window: {min_train_gws} GWs\n")

    for i in range(min_train_gws, len(gw_numbers) - 1):
        train_gws = gw_numbers[: i + 1]
        test_gw = gw_numbers[i + 1]

        train_df = df[df["gw_number"].isin(train_gws)]
        test_df = df[df["gw_number"] == test_gw]

        if len(test_df) == 0:
            continue

        X_train = train_df[FEATURE_COLS].fillna(0)
        y_train = train_df["target"]
        X_test = test_df[FEATURE_COLS].fillna(0)
        y_test = test_df["target"]

        model = RandomForestRegressor(
            n_estimators=100,
            max_depth=12,
            min_samples_leaf=5,
            random_state=42,
            n_jobs=-1,
        )
        model.fit(X_train, y_train)
        preds = model.predict(X_test)

        all_preds.extend(preds)
        all_actuals.extend(y_test.values)
        all_gws.extend([test_gw] * len(preds))

    return np.array(all_preds), np.array(all_actuals), np.array(all_gws)


def train_final_model(df: pd.DataFrame) -> RandomForestRegressor:
    """Train the final model on ALL available data."""
    X = df[FEATURE_COLS].fillna(0)
    y = df["target"]

    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=12,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X, y)
    return model


def main():
    print("=" * 60)
    print("  Fantasy Football ML — Model Training")
    print("=" * 60)

    db = SessionLocal()

    # 1. Build features
    print("\n[1/4] Building feature matrix...")
    df = build_feature_matrix(db)
    print(f"      {len(df)} samples, {df['player_id'].nunique()} players, "
          f"GW {df['gw_number'].min()}-{df['gw_number'].max()}")

    # 2. Walk-forward validation
    print("\n[2/4] Running walk-forward validation...")
    preds, actuals, gws = walk_forward_validate(df)

    mae = mean_absolute_error(actuals, preds)
    rmse = np.sqrt(mean_squared_error(actuals, preds))
    r2 = r2_score(actuals, preds)

    print(f"\n      Validation Results:")
    print(f"      MAE:  {mae:.4f}")
    print(f"      RMSE: {rmse:.4f}")
    print(f"      R²:   {r2:.4f}")
    print(f"      Samples tested: {len(preds)}")

    # 3. Train final model
    print("\n[3/4] Training final model on all data...")
    model = train_final_model(df)

    # Feature importances
    importances = dict(zip(FEATURE_COLS, model.feature_importances_))
    top_features = sorted(importances.items(), key=lambda x: x[1], reverse=True)[:15]

    print("\n      Top 15 Feature Importances:")
    for feat, imp in top_features:
        name = FEATURE_NAMES.get(feat, feat)
        bar = "█" * int(imp * 200)
        print(f"      {name:<30s} {imp:.4f}  {bar}")

    # 4. Save model + report
    print(f"\n[4/4] Saving model to {MODEL_PATH}...")
    joblib.dump(model, MODEL_PATH)

    report = {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "r2": round(r2, 4),
        "samples_trained": len(df),
        "samples_tested": len(preds),
        "top_features": [
            {"feature": f, "readable_name": FEATURE_NAMES.get(f, f), "importance": round(v, 4)}
            for f, v in top_features
        ],
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2))
    print(f"      Report saved to {REPORT_PATH}")

    db.close()
    print("\nDone!")


if __name__ == "__main__":
    main()
