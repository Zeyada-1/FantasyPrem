"""Score computation pipeline: Run the scoring engine on all imported raw stats.

Usage:
    cd fantasy-football
    PYTHONPATH=. python -m backend.pipeline.compute_scores

Computes:
  - fpl_points: real FPL points from the API
  - extra_points: our bonus points for glue-player actions
  - total_points: fpl_points + extra_points (the primary score)
  - category scores: secondary performance analysis (radar chart)
"""

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.database import SessionLocal
from backend.app.models.player import Player
from backend.app.models.score import PlayerGameweekScore
from backend.app.models.stats import PlayerGameweekRawStats
from backend.scoring.engine import (
    compute_category_scores,
    compute_extra_points,
    compute_total_score,
    normalize_scores_batch,
    normalize_total_scores_across_positions,
)


def compute_all_scores(db: Session):
    """Compute scores for all player-gameweek combinations."""

    stats_records = (
        db.query(PlayerGameweekRawStats, Player.position)
        .join(Player, PlayerGameweekRawStats.player_id == Player.id)
        .all()
    )

    if not stats_records:
        print("No raw stats found. Run fetch_data.py first.")
        return

    print(f"Computing scores for {len(stats_records)} stat records...")

    # ── Pass 1: Compute all raw data ──
    raw_scores = []
    positions = []
    stats_list = []
    fpl_points_list = []
    extra_points_list = []
    extra_breakdowns = []

    for stats, position in stats_records:
        # Real FPL points (from API)
        fpl_pts = stats.fpl_total_points

        # Our extra bonus points
        extra_pts, breakdown = compute_extra_points(stats, position)

        # Category scores for radar chart (secondary analysis)
        raw = compute_category_scores(stats)

        raw_scores.append(raw)
        positions.append(position)
        stats_list.append(stats)
        fpl_points_list.append(fpl_pts)
        extra_points_list.append(extra_pts)
        extra_breakdowns.append(breakdown)

    # ── Pass 2: Normalize category scores (for radar chart) ──
    print("Normalizing category scores per position group...")
    normalized = normalize_scores_batch(raw_scores, positions)

    print("Computing weighted totals for performance analysis...")
    all_totals = []
    for i, position in enumerate(positions):
        total = compute_total_score(normalized[i], position)
        all_totals.append(total)

    print("Normalizing across positions (target mean=5.0)...")
    adjusted_totals = normalize_total_scores_across_positions(
        all_totals, positions, target_mean=5.0, target_std=1.5
    )

    # ── Pass 3: Write to DB ──
    print("Storing scores...")
    created = 0
    updated = 0

    for i, (stats, position) in enumerate(zip(stats_list, positions)):
        fpl_pts = fpl_points_list[i]
        extra_pts = extra_points_list[i]
        total_pts = fpl_pts + extra_pts
        norm_scores = normalized[i]
        perf_total = adjusted_totals[i]

        existing = db.query(PlayerGameweekScore).filter(
            PlayerGameweekScore.player_id == stats.player_id,
            PlayerGameweekScore.gameweek_id == stats.gameweek_id,
        ).first()

        import json
        fields = {
            "fpl_points": fpl_pts,
            "extra_points": extra_pts,
            "total_points": total_pts,
            "extra_breakdown": json.dumps(extra_breakdowns[i]) if extra_breakdowns[i] else None,
            "total_score": perf_total,
            "goal_contribution_score": round(norm_scores.get("goal_contribution", 0) * 10, 2),
            "passing_score": round(norm_scores.get("passing", 0) * 10, 2),
            "defending_score": round(norm_scores.get("defending", 0) * 10, 2),
            "possession_score": round(norm_scores.get("possession", 0) * 10, 2),
            "pressing_score": round(norm_scores.get("pressing", 0) * 10, 2),
            "discipline_score": round(norm_scores.get("discipline", 0) * 10, 2),
            "goalkeeping_score": round(norm_scores.get("goalkeeping", 0) * 10, 2),
            "traditional_score": float(fpl_pts),
        }

        if existing:
            for k, v in fields.items():
                setattr(existing, k, v)
            updated += 1
        else:
            score = PlayerGameweekScore(
                player_id=stats.player_id,
                gameweek_id=stats.gameweek_id,
                **fields,
            )
            db.add(score)
            created += 1

        if (i + 1) % 1000 == 0:
            db.commit()
            print(f"  Progress: {i + 1}/{len(stats_list)} records...")

    db.commit()
    print(f"  Created {created} new scores, updated {updated} existing")

    # ── Summary ──
    _print_summary(db)


def _print_summary(db: Session):
    """Print scoring summary for verification."""
    print()
    print("=" * 70)
    print("EXTRA POINTS SUMMARY BY POSITION")
    print("=" * 70)

    for pos in ("GK", "DEF", "MID", "FWD"):
        result = (
            db.query(
                func.avg(PlayerGameweekScore.extra_points).label("avg_extra"),
                func.max(PlayerGameweekScore.extra_points).label("max_extra"),
                func.avg(PlayerGameweekScore.fpl_points).label("avg_fpl"),
                func.avg(PlayerGameweekScore.total_points).label("avg_total"),
            )
            .join(Player, PlayerGameweekScore.player_id == Player.id)
            .filter(Player.position == pos)
            .first()
        )
        if result and result.avg_extra is not None:
            print(
                f"  {pos:<4} | Avg FPL: {float(result.avg_fpl):>5.1f} | "
                f"Avg Extra: {float(result.avg_extra):>+5.2f} | "
                f"Max Extra: {int(result.max_extra):>+3d} | "
                f"Avg Total: {float(result.avg_total):>5.1f}"
            )

    print()
    print("=" * 70)
    print("TOP 15 PLAYERS BY TOTAL SEASON POINTS")
    print("=" * 70)

    results = (
        db.query(
            Player.name,
            Player.position,
            func.sum(PlayerGameweekScore.total_points).label("season_total"),
            func.sum(PlayerGameweekScore.fpl_points).label("season_fpl"),
            func.sum(PlayerGameweekScore.extra_points).label("season_extra"),
            func.count(PlayerGameweekScore.id).label("games"),
        )
        .join(PlayerGameweekScore, Player.id == PlayerGameweekScore.player_id)
        .group_by(Player.id, Player.name, Player.position)
        .having(func.count(PlayerGameweekScore.id) >= 5)
        .order_by(func.sum(PlayerGameweekScore.total_points).desc())
        .limit(15)
        .all()
    )

    print(f"{'Name':<25} {'Pos':<5} {'Total':>6} {'FPL':>6} {'Extra':>6} {'Games':>6}")
    print("-" * 70)
    for r in results:
        print(
            f"{r.name:<25} {r.position:<5} "
            f"{int(r.season_total):>6} {int(r.season_fpl):>6} "
            f"{int(r.season_extra):>+6} {r.games:>6}"
        )


def main():
    db = SessionLocal()
    try:
        compute_all_scores(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
