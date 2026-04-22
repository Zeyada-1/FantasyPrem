# Scoring Methodology

## Problem

Traditional fantasy football (e.g., FPL) scoring systems are heavily biased toward attacking output — goals and assists account for the majority of points. This systematically undervalues players whose primary contributions are defensive or tactical: defensive midfielders, centre-backs, and full-backs who contribute through tackles, interceptions, progressive passing, and pressing.

## Our Approach

We use a **category-based weighted scoring model** with **position-specific weight profiles**.

### Scoring Categories

| Category | Metrics Used |
|----------|-------------|
| Goal Contribution | Goals, Assists, xG, xA |
| Passing | Key passes, Progressive passes, Pass completion %, Through balls |
| Defending | Tackles won, Interceptions, Blocks, Clearances |
| Possession | Progressive carries, Successful dribbles, Final-third touches |
| Pressing | Pressures, Successful pressures |
| Discipline | Yellow cards, Red cards, Fouls committed (negative) |
| Goalkeeping | Saves, Save %, Clean sheets |

### Formula

```
player_score = Σ (weight[position][category] × normalized_category_score) × 10
```

Each raw metric is normalized using min-max scaling within the same position group for the season, ensuring fair comparison.

### Position Weight Profiles

Weights are tunable and sum to 1.0 per position. See `backend/scoring/weights.py` for the default values.

## Data Source

All player statistics are sourced from FBref (via the `soccerdata` Python library), which provides the most comprehensive free advanced football statistics available.
