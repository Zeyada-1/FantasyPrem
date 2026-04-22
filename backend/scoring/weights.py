"""Default scoring weight configurations per position.

Each position has weights for 7 scoring categories.
Weights must sum to 1.0 for each position.
"""

# Category keys
GOAL_CONTRIBUTION = "goal_contribution"
PASSING = "passing"
DEFENDING = "defending"
POSSESSION = "possession"
PRESSING = "pressing"
DISCIPLINE = "discipline"
GOALKEEPING = "goalkeeping"

CATEGORIES = [
    GOAL_CONTRIBUTION,
    PASSING,
    DEFENDING,
    POSSESSION,
    PRESSING,
    DISCIPLINE,
    GOALKEEPING,
]

# Position-specific weight profiles
DEFAULT_WEIGHTS: dict[str, dict[str, float]] = {
    "GK": {
        GOAL_CONTRIBUTION: 0.00,
        PASSING: 0.10,
        DEFENDING: 0.15,
        POSSESSION: 0.00,
        PRESSING: 0.10,
        DISCIPLINE: 0.10,
        GOALKEEPING: 0.55,
    },
    "DEF": {
        GOAL_CONTRIBUTION: 0.10,
        PASSING: 0.15,
        DEFENDING: 0.35,
        POSSESSION: 0.10,
        PRESSING: 0.15,
        DISCIPLINE: 0.10,
        GOALKEEPING: 0.00,
    },
    # Defensive midfielder — high defending + passing
    "DM": {
        GOAL_CONTRIBUTION: 0.10,
        PASSING: 0.25,
        DEFENDING: 0.30,
        POSSESSION: 0.10,
        PRESSING: 0.15,
        DISCIPLINE: 0.10,
        GOALKEEPING: 0.00,
    },
    # Attacking midfielder — high goal contribution + passing
    "AM": {
        GOAL_CONTRIBUTION: 0.30,
        PASSING: 0.25,
        DEFENDING: 0.05,
        POSSESSION: 0.15,
        PRESSING: 0.10,
        DISCIPLINE: 0.10,
        GOALKEEPING: 0.00,
    },
    # Generic MID fallback (balanced between DM and AM)
    "MID": {
        GOAL_CONTRIBUTION: 0.20,
        PASSING: 0.25,
        DEFENDING: 0.15,
        POSSESSION: 0.15,
        PRESSING: 0.15,
        DISCIPLINE: 0.10,
        GOALKEEPING: 0.00,
    },
    "FWD": {
        GOAL_CONTRIBUTION: 0.40,
        PASSING: 0.15,
        DEFENDING: 0.05,
        POSSESSION: 0.20,
        PRESSING: 0.10,
        DISCIPLINE: 0.05,
        GOALKEEPING: 0.00,
    },
}

# Traditional FPL-style scoring (for comparison/evaluation)
TRADITIONAL_FPL_POINTS = {
    "goal": {"GK": 6, "DEF": 6, "MID": 5, "FWD": 4},
    "assist": {"GK": 3, "DEF": 3, "MID": 3, "FWD": 3},
    "clean_sheet": {"GK": 4, "DEF": 4, "MID": 1, "FWD": 0},
    "yellow_card": -1,
    "red_card": -3,
    "save_3": 1,  # 1 point per 3 saves (GK only)
}


# ── Extra bonus points: our twist on top of real FPL points ──
# These reward "glue players" whose contributions go unnoticed.
# Thresholds are based on actual data distributions (p90/p95 values).
# Format: list of (stat_name, threshold, points, label) tuples.
# A player earns the bonus if stat >= threshold.
EXTRA_POINTS_RULES: dict[str, list[tuple[str, float, int, str]]] = {
    "DEF": [
        # Tackles: avg=1.37, p90=3, p95=4
        ("tackles", 3, 1, "3+ tackles"),
        ("tackles", 6, 1, "6+ tackles"),
        # Clearances/blocks/interceptions: avg=4.84, p90=10
        ("clearances_blocks_interceptions", 8, 1, "8+ clearances/blocks/interceptions"),
        # Recoveries: avg=2.98, p90=6
        ("recoveries", 5, 1, "5+ recoveries"),
        # Max: 4 per GW
    ],
    "MID": [
        # Tackles: avg=1.23, p90=3
        ("tackles", 3, 1, "3+ tackles"),
        # Recoveries: avg=2.93, p90=6
        ("recoveries", 5, 1, "5+ recoveries"),
        # Creativity (FPL ICT): avg=13.2, p90=33, p95=43
        ("creativity", 35.0, 1, "High creativity (35+)"),
        # Influence: avg=12.7, p90=34, p95=43
        ("influence", 40.0, 1, "High influence (40+)"),
        # Max: 4 per GW
    ],
    "GK": [
        # Saves: avg=2.72, p90=5
        ("saves", 4, 1, "4+ saves"),
        ("saves", 7, 1, "7+ saves"),
        # Shot-stopping: conceded fewer goals than expected
        ("xg_prevention", 1.0, 1, "xG prevention 1.0+"),
        # Max: 3 per GW
    ],
    "FWD": [
        # Pressing/work rate — rare for forwards
        ("tackles", 2, 1, "2+ tackles"),
        ("recoveries", 3, 1, "3+ recoveries"),
        # Max: 2 per GW
    ],
}

# Discipline penalties (applied to ALL positions)
DISCIPLINE_PENALTIES = {
    "yellow_card": -1,
    "red_card": -3,
}
