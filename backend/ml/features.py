"""Feature engineering for the ML prediction model.

Builds a feature matrix from raw stats and computed scores.
Each row = one player-gameweek, with rolling averages and context features.
The target variable is the *next* gameweek's total_points (FPL + extra).
"""

import pandas as pd
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.models.fixture import Fixture
from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.score import PlayerGameweekScore
from backend.app.models.stats import PlayerGameweekRawStats
from backend.app.models.team import Team


def load_raw_data(db: Session) -> pd.DataFrame:
    """Load all player-gameweek records as a DataFrame."""
    rows = (
        db.query(
            PlayerGameweekRawStats.player_id,
            PlayerGameweekRawStats.gameweek_id,
            Gameweek.number.label("gw_number"),
            Player.position,
            Player.team_id,
            Player.price,
            PlayerGameweekRawStats.minutes_played,
            PlayerGameweekRawStats.goals,
            PlayerGameweekRawStats.assists,
            PlayerGameweekRawStats.xg,
            PlayerGameweekRawStats.xa,
            PlayerGameweekRawStats.xgi,
            PlayerGameweekRawStats.tackles,
            PlayerGameweekRawStats.clearances_blocks_interceptions,
            PlayerGameweekRawStats.recoveries,
            PlayerGameweekRawStats.influence,
            PlayerGameweekRawStats.creativity,
            PlayerGameweekRawStats.threat,
            PlayerGameweekRawStats.ict_index,
            PlayerGameweekRawStats.yellow_cards,
            PlayerGameweekRawStats.red_cards,
            PlayerGameweekRawStats.saves,
            PlayerGameweekRawStats.clean_sheet,
            PlayerGameweekRawStats.goals_conceded,
            PlayerGameweekRawStats.was_home,
            PlayerGameweekRawStats.opponent_team_id,
            PlayerGameweekRawStats.fpl_total_points,
            PlayerGameweekRawStats.bps,
            PlayerGameweekScore.total_score,
            PlayerGameweekScore.goal_contribution_score,
            PlayerGameweekScore.passing_score,
            PlayerGameweekScore.defending_score,
            PlayerGameweekScore.possession_score,
            PlayerGameweekScore.pressing_score,
            PlayerGameweekScore.discipline_score,
            PlayerGameweekScore.goalkeeping_score,
            PlayerGameweekScore.traditional_score,
            PlayerGameweekScore.total_points,
        )
        .join(Gameweek, PlayerGameweekRawStats.gameweek_id == Gameweek.id)
        .join(Player, PlayerGameweekRawStats.player_id == Player.id)
        .join(
            PlayerGameweekScore,
            (PlayerGameweekScore.player_id == PlayerGameweekRawStats.player_id)
            & (PlayerGameweekScore.gameweek_id == PlayerGameweekRawStats.gameweek_id),
        )
        .order_by(PlayerGameweekRawStats.player_id, Gameweek.number)
        .all()
    )

    df = pd.DataFrame(rows, columns=[
        "player_id", "gameweek_id", "gw_number", "position", "team_id", "price",
        "minutes_played", "goals", "assists", "xg", "xa", "xgi",
        "tackles", "cbi", "recoveries",
        "influence", "creativity", "threat", "ict_index",
        "yellow_cards", "red_cards", "saves", "clean_sheet", "goals_conceded",
        "was_home", "opponent_team_id", "fpl_total_points", "bps",
        "total_score", "goal_contribution_score", "passing_score",
        "defending_score", "possession_score", "pressing_score",
        "discipline_score", "goalkeeping_score", "traditional_score",
        "total_points",
    ])
    return df


def compute_opponent_strength(db: Session) -> dict:
    """Compute average goals conceded per team (defensive strength)."""
    # Home goals conceded = away_score, Away goals conceded = home_score
    rows = (
        db.query(
            Fixture.home_team_id,
            Fixture.away_team_id,
            Fixture.home_score,
            Fixture.away_score,
        )
        .filter(Fixture.played == True)
        .all()
    )

    conceded = {}  # team_id -> list of goals conceded
    for home_id, away_id, home_score, away_score in rows:
        if home_score is None or away_score is None:
            continue
        conceded.setdefault(home_id, []).append(away_score)
        conceded.setdefault(away_id, []).append(home_score)

    return {
        team_id: sum(vals) / len(vals) if vals else 1.5
        for team_id, vals in conceded.items()
    }


def build_feature_matrix(db: Session) -> pd.DataFrame:
    """Build the full feature matrix with rolling averages and context.

    Returns a DataFrame where each row is a training sample:
    features for gameweek N → target = total_score in gameweek N+1.
    """
    df = load_raw_data(db)
    if df.empty:
        return pd.DataFrame()

    opponent_strength = compute_opponent_strength(db)

    # Sort by player and gameweek
    df = df.sort_values(["player_id", "gw_number"]).reset_index(drop=True)

    # Convert boolean columns
    df["was_home"] = df["was_home"].astype(int)
    df["clean_sheet"] = df["clean_sheet"].astype(int)

    # Rolling features (per player)
    score_cols = [
        "total_points", "total_score", "goal_contribution_score", "passing_score",
        "defending_score", "possession_score", "pressing_score",
    ]
    stat_cols = [
        "minutes_played", "goals", "assists", "xg", "xa",
        "influence", "creativity", "threat", "ict_index", "bps",
    ]
    rolling_cols = score_cols + stat_cols

    for window in [3, 5]:
        rolled = (
            df.groupby("player_id")[rolling_cols]
            .rolling(window, min_periods=1)
            .mean()
            .reset_index(level=0, drop=True)
        )
        rolled.columns = [f"{c}_roll{window}" for c in rolling_cols]
        df = pd.concat([df, rolled], axis=1)

    # Season average up to this point (expanding mean)
    expanding = (
        df.groupby("player_id")[score_cols]
        .expanding(min_periods=1)
        .mean()
        .reset_index(level=0, drop=True)
    )
    expanding.columns = [f"{c}_season_avg" for c in score_cols]
    df = pd.concat([df, expanding], axis=1)

    # Opponent defensive strength
    df["opponent_strength"] = df["opponent_team_id"].map(opponent_strength).fillna(1.5)

    # Value ratio: total_points / price
    df["value_ratio"] = df["total_points"] / df["price"].clip(lower=0.1)

    # Minutes trend: rolling 3-game average vs 5-game
    df["minutes_trend"] = df["minutes_played_roll3"] - df["minutes_played_roll5"]

    # Position encoding
    df["pos_GK"] = (df["position"] == "GK").astype(int)
    df["pos_DEF"] = (df["position"] == "DEF").astype(int)
    df["pos_MID"] = (df["position"] == "MID").astype(int)
    df["pos_FWD"] = (df["position"] == "FWD").astype(int)

    # Target: next gameweek's total_points for this player
    df["target"] = df.groupby("player_id")["total_points"].shift(-1)

    # Drop rows with no target (last gameweek for each player)
    df = df.dropna(subset=["target"])

    # Only include players who actually played (>0 min)
    df = df[df["minutes_played"] > 0]

    return df


# Feature columns used by the model
FEATURE_COLS = [
    # Rolling 3-game averages
    "total_points_roll3", "total_score_roll3",
    "goal_contribution_score_roll3", "passing_score_roll3",
    "defending_score_roll3", "possession_score_roll3", "pressing_score_roll3",
    "minutes_played_roll3", "goals_roll3", "assists_roll3", "xg_roll3", "xa_roll3",
    "influence_roll3", "creativity_roll3", "threat_roll3", "ict_index_roll3", "bps_roll3",
    # Rolling 5-game averages
    "total_points_roll5", "total_score_roll5",
    "goal_contribution_score_roll5", "passing_score_roll5",
    "defending_score_roll5", "possession_score_roll5", "pressing_score_roll5",
    "minutes_played_roll5", "goals_roll5", "assists_roll5", "xg_roll5", "xa_roll5",
    "influence_roll5", "creativity_roll5", "threat_roll5", "ict_index_roll5", "bps_roll5",
    # Season averages
    "total_points_season_avg", "total_score_season_avg",
    "goal_contribution_score_season_avg",
    "passing_score_season_avg", "defending_score_season_avg",
    "possession_score_season_avg", "pressing_score_season_avg",
    # Context features
    "was_home", "opponent_strength", "price", "value_ratio", "minutes_trend",
    # Position
    "pos_GK", "pos_DEF", "pos_MID", "pos_FWD",
]

# Readable names for feature importance display
FEATURE_NAMES = {
    "total_points_roll3": "Recent Points (3-game)",
    "total_points_roll5": "Points (5-game)",
    "total_points_season_avg": "Season Avg Points",
    "total_score_roll3": "Recent Form (3-game)",
    "total_score_roll5": "Form (5-game)",
    "total_score_season_avg": "Season Average",
    "goal_contribution_score_roll3": "Goal Threat (recent)",
    "passing_score_roll3": "Passing (recent)",
    "defending_score_roll3": "Defending (recent)",
    "xg_roll3": "Expected Goals (recent)",
    "xa_roll3": "Expected Assists (recent)",
    "influence_roll3": "Influence (recent)",
    "creativity_roll3": "Creativity (recent)",
    "threat_roll3": "Threat (recent)",
    "ict_index_roll3": "ICT Index (recent)",
    "was_home": "Home Advantage",
    "opponent_strength": "Fixture Difficulty",
    "price": "Price",
    "value_ratio": "Value Ratio",
    "minutes_trend": "Minutes Trend",
    "bps_roll3": "Bonus Points (recent)",
    # 5-game rolling
    "goal_contribution_score_roll5": "Goal Threat (5-game)",
    "passing_score_roll5": "Passing (5-game)",
    "defending_score_roll5": "Defending (5-game)",
    "possession_score_roll5": "Possession (5-game)",
    "pressing_score_roll5": "Pressing (5-game)",
    "minutes_played_roll3": "Minutes (recent)",
    "minutes_played_roll5": "Minutes (5-game)",
    "goals_roll3": "Goals (recent)",
    "goals_roll5": "Goals (5-game)",
    "assists_roll3": "Assists (recent)",
    "assists_roll5": "Assists (5-game)",
    "xg_roll5": "Expected Goals (5-game)",
    "xa_roll5": "Expected Assists (5-game)",
    "influence_roll5": "Influence (5-game)",
    "creativity_roll5": "Creativity (5-game)",
    "threat_roll5": "Threat (5-game)",
    "ict_index_roll5": "ICT Index (5-game)",
    "bps_roll5": "Bonus Points (5-game)",
    # Season averages
    "goal_contribution_score_season_avg": "Goal Threat (season)",
    "passing_score_season_avg": "Passing (season)",
    "defending_score_season_avg": "Defending (season)",
    "possession_score_season_avg": "Possession (season)",
    "pressing_score_season_avg": "Pressing (season)",
    # Position
    "pos_GK": "Goalkeeper",
    "pos_DEF": "Defender",
    "pos_MID": "Midfielder",
    "pos_FWD": "Forward",
}
