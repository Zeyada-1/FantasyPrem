"""Core scoring engine that computes weighted scores from raw stats.

This is the academic centerpiece of the project. It takes raw per-match
stats and computes a fair, position-aware score for each player.
"""

from backend.app.models.stats import PlayerGameweekRawStats
from backend.scoring.weights import (
    CATEGORIES,
    DEFAULT_WEIGHTS,
    DISCIPLINE_PENALTIES,
    EXTRA_POINTS_RULES,
    TRADITIONAL_FPL_POINTS,
)


def compute_category_scores(stats: PlayerGameweekRawStats) -> dict[str, float]:
    """Compute raw (unnormalized) scores for each category from match stats.

    These raw scores represent the contribution in each category before
    normalization. Higher is better for all categories.
    """
    # ICT 0.1x is cosmetic for single-stat categories (min-max eliminates it) but
    # load-bearing in pressing, where it balances influence (max ~50) against recoveries.
    return {
        "goal_contribution": (
            stats.goals * 4.0
            + stats.assists * 3.0
            + stats.xg * 2.0
            + stats.xa * 1.5
            + stats.xgi * 1.0
        ),
        "passing": (
            # Creativity captures key passes, through balls, chance creation
            stats.creativity * 0.1
        ),
        "defending": (
            stats.tackles * 2.0
            + stats.clearances_blocks_interceptions * 1.5
            + stats.recoveries * 1.0
            + stats.defensive_contribution * 2.0
        ),
        "possession": (
            # Threat captures shots, touches in box, goal-scoring actions
            stats.threat * 0.1
        ),
        "pressing": (
            # Influence captures overall match involvement
            stats.influence * 0.1
            + stats.recoveries * 0.5
        ),
        "discipline": (
            # Negative: fewer cards = higher score
            # Clean game = 10, one yellow = 6, two yellows = 2, red = 0
            max(0.0, 10.0 - stats.yellow_cards * 4.0 - stats.red_cards * 10.0)
        ),
        "goalkeeping": (
            stats.saves * 2.0
            + stats.penalties_saved * 5.0
            + (5.0 if stats.clean_sheet else 0.0)
            + max(0.0, (stats.xg_conceded - stats.goals_conceded) * 3.0)
        ),
    }


def normalize_scores_batch(
    all_raw_scores: list[dict[str, float]],
    positions: list[str],
) -> list[dict[str, float]]:
    """Normalize raw category scores using min-max scaling per position group.

    Args:
        all_raw_scores: List of raw category score dicts (one per player-gameweek).
        positions: Corresponding position for each entry.

    Returns:
        List of normalized category score dicts (values in 0-1 range).
    """
    if not all_raw_scores:
        return []

    # Group indices by position
    position_groups: dict[str, list[int]] = {}
    for i, pos in enumerate(positions):
        group = pos if pos in ("GK", "DEF", "MID", "FWD") else "MID"
        position_groups.setdefault(group, []).append(i)

    normalized = [{} for _ in all_raw_scores]

    for category in CATEGORIES:
        for group_pos, indices in position_groups.items():
            values = [all_raw_scores[i][category] for i in indices]
            min_val = min(values)
            max_val = max(values)

            for i in indices:
                if max_val == min_val:
                    normalized[i][category] = 0.5
                else:
                    normalized[i][category] = (
                        (all_raw_scores[i][category] - min_val)
                        / (max_val - min_val)
                    )

    return normalized


def compute_total_score(
    category_scores: dict[str, float],
    position: str,
    weights: dict[str, dict[str, float]] | None = None,
) -> float:
    """Compute the weighted total score from normalized category scores.

    Args:
        category_scores: Normalized scores per category (0-1).
        position: Player position to select weight profile.
        weights: Custom weights. If None, uses DEFAULT_WEIGHTS.

    Returns:
        Total weighted score (0-10 scale).
    """
    if weights is None:
        weights = DEFAULT_WEIGHTS

    # Fall back to generic MID if position not found
    weight_profile = weights.get(position, weights.get("MID", {}))

    total = 0.0
    for category in CATEGORIES:
        w = weight_profile.get(category, 0.0)
        score = category_scores.get(category, 0.0)
        total += w * score

    # Scale to 0-10 for readability
    return round(total * 10, 2)


def normalize_total_scores_across_positions(
    total_scores: list[float],
    positions: list[str],
    target_mean: float = 5.0,
    target_std: float = 1.5,
) -> list[float]:
    """Normalize total scores so each position group has the same average.

    Without this, GKs/DEFs systematically outscore MIDs/FWDs due to
    per-position category normalization giving them consistently high
    scores in their dominant categories.

    Approach: z-score normalize within each position group, then
    rescale to a common target distribution (mean=5.0, std=1.5).

    Args:
        total_scores: Raw weighted total scores (0-10 scale).
        positions: Position for each entry (same length as total_scores).
        target_mean: Desired mean for all positions.
        target_std: Desired standard deviation.

    Returns:
        Adjusted total scores (clamped to 0-10).
    """
    # (5.0, 1.5) puts ~95% of values in [2.0, 8.0], reserving the tails for exceptional/poor.
    import statistics

    if not total_scores:
        return []

    result = list(total_scores)

    # Group by position
    groups: dict[str, list[int]] = {}
    for i, pos in enumerate(positions):
        group = pos if pos in ("GK", "DEF", "MID", "FWD") else "MID"
        groups.setdefault(group, []).append(i)

    for group_pos, indices in groups.items():
        values = [total_scores[i] for i in indices]

        if len(values) < 2:
            for i in indices:
                result[i] = target_mean
            continue

        group_mean = statistics.mean(values)
        group_std = statistics.stdev(values)

        if group_std < 0.01:
            # No variance — just set to target mean
            for i in indices:
                result[i] = target_mean
        else:
            for i in indices:
                z = (total_scores[i] - group_mean) / group_std
                adjusted = target_mean + z * target_std
                result[i] = round(max(0.0, min(10.0, adjusted)), 2)

    return result


def compute_extra_points(
    stats: PlayerGameweekRawStats, position: str
) -> tuple[int, list[str]]:
    """Compute our extra bonus points that reward glue-player actions.

    These are added ON TOP of the real FPL points. Position-specific
    thresholds reward tackles, recoveries, clearances, creativity, etc.

    Returns:
        (extra_points, breakdown) where breakdown lists which bonuses triggered.
    """
    rules = EXTRA_POINTS_RULES.get(position, [])
    total = 0
    breakdown: list[str] = []

    for stat_name, threshold, points, label in rules:
        # Special computed stat for GK xG prevention
        if stat_name == "xg_prevention":
            value = stats.xg_conceded - stats.goals_conceded
        else:
            value = getattr(stats, stat_name, 0)

        if value >= threshold:
            total += points
            breakdown.append(label)

    # Discipline penalties (all positions)
    if stats.yellow_cards > 0:
        penalty = stats.yellow_cards * DISCIPLINE_PENALTIES["yellow_card"]
        total += penalty
        breakdown.append(f"Yellow card ({penalty})")
    if stats.red_cards > 0:
        penalty = stats.red_cards * DISCIPLINE_PENALTIES["red_card"]
        total += penalty
        breakdown.append(f"Red card ({penalty})")

    return total, breakdown


def compute_traditional_fpl_score(
    stats: PlayerGameweekRawStats, position: str
) -> float:
    """Return the actual FPL points (from the API) for comparison."""
    return float(stats.fpl_total_points)
