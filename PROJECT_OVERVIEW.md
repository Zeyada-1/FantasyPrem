# FantasyXI — Complete Project Overview

> A full-stack Fantasy Premier League platform with position-aware scoring, ML-driven player recommendations, and a modern React UI.
> **CS Final Year Project by Ahmed Zeyada.**

This document is the single source of truth for the project. Paste it into any chat assistant to give it full context on how the system works — architecture, data model, scoring methodology, ML pipeline, REST API, frontend pages, and operational workflows.

---

## 1. Project Pitch (What & Why)

**Problem.** Traditional fantasy football scoring (FPL, Dream Team, etc.) is overwhelmingly biased toward attacking output — goals and assists account for most points. This systematically undervalues "glue players" whose contributions are defensive or tactical: holding midfielders, centre-backs, full-backs who win tackles, press, recover balls, and spray progressive passes.

**Solution.** FantasyXI layers two innovations on top of the standard FPL data:

1. **Position-aware weighted scoring.** A seven-category model with position-specific weight profiles (GK, DEF, DM, MID, AM, FWD). Each player's raw stats are normalized within their position group and weighted so a top defensive midfielder can rank as highly as a top striker.
2. **Extra bonus points.** On top of FPL's own points, we award bonus points for threshold-based actions (3+ tackles, 5+ recoveries, 35+ creativity, etc.) that traditional systems ignore. `total_points = fpl_points + extra_points`.
3. **AI recommendations.** A hybrid of (a) rule-based scoring (form, season avg, fixture difficulty, value) and (b) a Random Forest regressor that predicts next-gameweek points. Outputs a ranked recommendation score and an AI-predicted "Team of the Week" in 1-4-4-2 formation.

**Season.** 2025–2026 Premier League. At time of writing, data extends through GW33 (current), with GW34 as next.

---

## 2. Tech Stack

### Backend (`backend/`)
| Layer | Technology | Version |
|-------|------------|---------|
| Web framework | FastAPI | 0.115.0 |
| ASGI server | Uvicorn | 0.30.6 |
| ORM | SQLAlchemy 2 (declarative, typed `Mapped[]`) | 2.0.35 |
| Database | SQLite (file: `fantasy_football.db`) | — |
| Migrations | Alembic | 1.13.2 |
| Settings | pydantic-settings (reads `.env`) | 2.5.2 |
| Data fetching | `requests` → official FPL API | 2.32.3 |
| Data wrangling | pandas, numpy | 2.2.3 / 1.26.4 |
| ML | scikit-learn (RandomForestRegressor), joblib | 1.5.2 / 1.4.2 |
| Exploration | Jupyter, matplotlib | — |

### Frontend (`frontend/`)
| Layer | Technology | Version |
|-------|------------|---------|
| Framework | React | 19.2.4 |
| Build | Vite | 8.0.1 |
| Routing | react-router-dom | 7.14.0 |
| UI | Material-UI (MUI) + Emotion | 7.3.9 |
| Icons | @mui/icons-material | 7.3.9 |
| HTTP | axios | 1.14.0 |
| Charts | recharts | 3.8.1 |
| Animation | motion (Framer Motion) | 12.38.0 |

### Data Source
**Official Fantasy Premier League API** — `https://fantasy.premierleague.com/api/`

- `/bootstrap-static/` — teams, players, gameweeks, prices, status
- `/fixtures/` — all season fixtures with scores/kickoff times
- `/element-summary/{player_id}/` — per-gameweek history for one player
- `/event/{gw_id}/live/` — all players' stats for one gameweek in one call (fast refresh)

Player photos: `https://resources.premierleague.com/premierleague/photos/players/110x140/p{code}.png`
Team badges: `https://resources.premierleague.com/premierleague/badges/70/t{code}.png`

---

## 3. Repository Structure

```
fantasy-football/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS + router registration
│   │   ├── config.py            # Pydantic settings (reads .env)
│   │   ├── database.py          # SQLAlchemy engine, SessionLocal, Base, get_db
│   │   ├── models/              # SQLAlchemy ORM models (one file per table)
│   │   │   ├── team.py          # Team
│   │   │   ├── player.py        # Player
│   │   │   ├── gameweek.py      # Gameweek
│   │   │   ├── fixture.py       # Fixture
│   │   │   ├── stats.py         # PlayerGameweekRawStats (raw FPL data)
│   │   │   ├── score.py         # PlayerGameweekScore (computed)
│   │   │   ├── recommendation.py  # Recommendation (ML + rule output)
│   │   │   └── user_team.py     # UserTeam, UserTeamPlayer (the fantasy squad)
│   │   ├── schemas/             # Pydantic response schemas
│   │   ├── routers/             # FastAPI endpoint groups
│   │   │   ├── players.py       # GET /api/players, /api/players/{id}
│   │   │   ├── scores.py        # Leaderboard, player scores, legacy TOTW
│   │   │   ├── team.py          # User squad CRUD + captain
│   │   │   ├── recommendations.py  # AI picks + AI Team of the Week
│   │   │   ├── gameweeks.py     # Current GW, fixtures, team points, form
│   │   │   └── stats.py         # Top N by stat (goals, assists, saves…)
│   │   └── services/            # Business logic (called from routers)
│   │       ├── player_service.py
│   │       ├── team_service.py
│   │       └── recommendation_service.py
│   ├── scoring/                 # The scoring engine (academic centrepiece)
│   │   ├── weights.py           # Per-position weight profiles + extra-point rules
│   │   ├── engine.py            # compute_category_scores, compute_extra_points, normalization
│   │   └── normalizer.py        # Helpers
│   ├── ml/                      # Machine learning pipeline
│   │   ├── features.py          # Feature engineering (rolling avgs, expanding mean, fixture difficulty)
│   │   ├── train.py             # Walk-forward validation + final RandomForest training
│   │   ├── predict.py           # Inference on latest GW features
│   │   └── models/
│   │       ├── model.joblib     # Trained Random Forest (serialised)
│   │       └── report.json      # MAE/RMSE/R² + feature importances
│   ├── pipeline/                # Orchestration scripts (run in order)
│   │   ├── fetch_data.py        # FPL API → DB (teams, players, GWs, fixtures, history)
│   │   ├── compute_scores.py    # Raw stats → PlayerGameweekScore
│   │   └── generate_recommendations.py  # Rule-based + ML → Recommendation table
│   ├── alembic/                 # DB migrations (not actively used — `Base.metadata.create_all` on boot)
│   └── requirements.txt
│
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx              # Top-level layout, navigation, routing, GW badge
│       ├── index.css            # Global styles, pitch CSS, design tokens
│       ├── api/client.js        # axios wrappers — all backend calls live here
│       ├── components/
│       │   └── PitchView.jsx    # Reusable read-only pitch formation (AI TOTW)
│       └── pages/
│           ├── Dashboard.jsx    # Home — GW status, AI TOTW, leaderboard, team-week points
│           ├── Players.jsx      # Player database + top-stats cards + filterable table
│           ├── PlayerDetail.jsx # Single player: form chart, upcoming fixtures, stats
│           ├── MyTeam.jsx       # Interactive pitch — add/remove/captain, click popovers
│           ├── Recommendations.jsx  # Ranked AI picks with explanations
│           ├── Fixtures.jsx     # Per-GW fixtures with scores, team badges
│           └── ScoringRules.jsx # Explainer for the scoring methodology
│
├── data/                        # Raw cache (gitignored; kept via .gitkeep)
├── docs/
│   └── scoring_methodology.md   # Short methodology note
├── notebooks/
│   └── 01_data_exploration.ipynb
├── fantasy_football.db          # SQLite database (gitignored)
├── .env                         # Local config (gitignored)
└── .gitignore
```

---

## 4. Data Model (Database Schema)

All tables are SQLAlchemy 2.x declarative mapped classes. Primary keys are auto-increment integers.

### `teams`
| Column | Type | Notes |
|--------|------|-------|
| id | int | PK |
| name | str(50) | "Man City", "Liverpool", … |
| short_name | str(10) | "MCI", "LIV" |
| league | str(50) | "Premier League" |
| logo_url | str | PL CDN badge URL |

### `players`
| Column | Type | Notes |
|--------|------|-------|
| id | int | PK |
| name | str(100) | Full name from FPL |
| team_id | FK → teams.id | |
| position | str(3) | `GK` \| `DEF` \| `MID` \| `FWD` |
| detailed_position | str(50) \| null | e.g., "Defensive Midfielder" (optional) |
| price | float | FPL price in £m (e.g., 13.5) |
| photo_url | str(255) \| null | `null` if PL CDN returns 403 (~287/825 players) |
| is_available | bool | Derived from `status == 'a'` |
| status | str(3) | FPL: a (available), d (doubtful), i (injured), s (suspended), u (unavailable), n (not in squad) |
| news | text \| null | FPL injury/status note |
| chance_of_playing | int \| null | 0–100 |

### `gameweeks`
| Column | Type | Notes |
|--------|------|-------|
| id | int | PK |
| number | int (unique) | 1–38 |
| deadline_time | str(30) \| null | ISO-8601 string |
| season | str(20) | "2024-2025" (stored as literal label from config) |
| is_current, is_next, finished | bool | Synced from FPL API |
| average_score, highest_score | int \| null | Refreshed on every data sync |

### `fixtures`
| Column | Type | Notes |
|--------|------|-------|
| id | int | PK |
| gameweek_id, home_team_id, away_team_id | FK | |
| home_score, away_score | int \| null | null until played |
| played | bool | Mirrors FPL's `finished` |
| kickoff_time | str | ISO-8601 |

### `player_gameweek_raw_stats`  (1 row per player per played GW — ~500/GW)
Everything the scoring engine reads from. Populated by `fetch_data.py` (full history) or the incremental live endpoint (one GW at a time).

Key columns: `minutes_played, starts, goals, assists, xg, xa, xgi, tackles, clearances_blocks_interceptions, recoveries, defensive_contribution, influence, creativity, threat, ict_index, yellow_cards, red_cards, saves, clean_sheet, goals_conceded, penalties_saved, xg_conceded, was_home, opponent_team_id, fpl_total_points, bps, bonus`.

### `player_gameweek_scores`  (1 row per player per GW)
The output of the scoring engine. Two parallel systems:

**Primary points (integer):**
- `fpl_points` — real FPL points from API
- `extra_points` — our threshold bonuses
- `total_points` — **`fpl_points + extra_points`** (this is the main number displayed everywhere)
- `extra_breakdown` — JSON list like `["3+ tackles (+1)", "Yellow card (-1)"]`

**Secondary category scores (float, 0-10 scale) — for radar charts and feature engineering:**
- `total_score` — weighted sum of category scores
- `goal_contribution_score, passing_score, defending_score, possession_score, pressing_score, discipline_score, goalkeeping_score`
- `traditional_score` — legacy field (kept for back-compat)

### `recommendations`  (regenerated per GW)
| Column | Notes |
|--------|-------|
| player_id, gameweek_id | FK |
| recommendation_score | `0.4 * rule_based + 0.6 * ml_predicted` |
| predicted_score | Raw ML output |
| explanation_json | `{"top_factors": [...], "summary": "..."}` |

### `user_teams` + `user_team_players`  (the user's fantasy squad)
Single-user app — only one UserTeam ever exists (singleton). 15-player squad, £100m budget, max 3 per real-team. One captain at a time (doubled points).

---

## 5. The Scoring Engine (Academic Centrepiece)

Located in `backend/scoring/`. This is the project's key contribution and what differentiates it from FPL.

### 5.1 Two Parallel Scoring Systems

The app computes **both** in parallel and stores them on the same `PlayerGameweekScore` row:

**A. Points System (the headline number)**
```
total_points = fpl_points + extra_points
```
- `fpl_points` is the real FPL number (goals ×4–6, assists ×3, clean sheets ×4, yellow/red cards, saves, bonus).
- `extra_points` rewards threshold-based "glue" actions that FPL ignores.

**B. Category Score System (the radar chart)**
Each player-GW gets seven 0-1 normalized scores (goal contribution, passing, defending, possession, pressing, discipline, goalkeeping) and one weighted 0-10 `total_score`.

### 5.2 Category Score Computation (`scoring/engine.py`)

`compute_category_scores(stats)` produces raw (unnormalized) scores:

| Category | Formula |
|----------|---------|
| `goal_contribution` | `goals*4 + assists*3 + xg*2 + xa*1.5 + xgi*1` |
| `passing` | `creativity * 0.1` |
| `defending` | `tackles*2 + cbi*1.5 + recoveries*1 + defensive_contribution*2` |
| `possession` | `threat * 0.1` |
| `pressing` | `influence*0.1 + recoveries*0.5` |
| `discipline` | `max(0, 10 - yellow*4 - red*10)` |
| `goalkeeping` | `saves*2 + pen_saved*5 + (clean_sheet ? 5 : 0) + max(0, (xg_conceded - goals_conceded)*3)` |

Then `normalize_scores_batch()` min-max scales each category **within the same position group** for the whole dataset. This is crucial: comparing a defender's defending score against a striker's would make no sense.

`compute_total_score()` multiplies each normalized category by the position's weight and sums — then scales to 0–10.

`normalize_total_scores_across_positions()` does a final z-score adjustment across positions so GKs/DEFs don't systematically outscore MIDs/FWDs (without this, per-position normalization inflates the dominant-category scores of less versatile roles). Target distribution: mean 5.0, std 1.5, clamped to [0, 10].

### 5.3 Position Weight Profiles (`scoring/weights.py`)

Weights per position sum to 1.0. Defaults are tunable.

| Weight | GK | DEF | DM | MID | AM | FWD |
|--------|----|----|----|----|----|----|
| goal_contribution | 0.00 | 0.10 | 0.10 | 0.20 | 0.30 | 0.40 |
| passing | 0.10 | 0.15 | 0.25 | 0.25 | 0.25 | 0.15 |
| defending | 0.15 | 0.35 | 0.30 | 0.15 | 0.05 | 0.05 |
| possession | 0.00 | 0.10 | 0.10 | 0.15 | 0.15 | 0.20 |
| pressing | 0.10 | 0.15 | 0.15 | 0.15 | 0.10 | 0.10 |
| discipline | 0.10 | 0.10 | 0.10 | 0.10 | 0.10 | 0.05 |
| goalkeeping | 0.55 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

Generic `MID` is used as a fallback for players without a detailed position.

### 5.4 Extra Points Rules (`EXTRA_POINTS_RULES`)

Threshold-based bonuses on top of FPL points. Thresholds come from actual data distributions (p90/p95). Cumulative — a defender with 7 tackles earns +2 (one for ≥3, one for ≥6).

**DEF** (max +4/GW): ≥3 tackles (+1), ≥6 tackles (+1), ≥8 CBI (+1), ≥5 recoveries (+1)
**MID** (max +4/GW): ≥3 tackles (+1), ≥5 recoveries (+1), ≥35 creativity (+1), ≥40 influence (+1)
**GK** (max +3/GW): ≥4 saves (+1), ≥7 saves (+1), xG prevention ≥1.0 (+1)
**FWD** (max +2/GW): ≥2 tackles (+1), ≥3 recoveries (+1)

**Discipline penalties (all positions):** yellow card −1, red card −3.

`compute_extra_points(stats, position)` returns `(total, breakdown_list)`; the breakdown is stored as JSON on `PlayerGameweekScore.extra_breakdown` for the UI.

### 5.5 Run order
```bash
PYTHONPATH=. python -m backend.pipeline.compute_scores
```
Reads every row of `player_gameweek_raw_stats`, computes both scoring systems, persists to `player_gameweek_scores`.

---

## 6. Machine Learning Pipeline

Located in `backend/ml/`. Target = *next gameweek's* `total_points` (FPL + extra).

### 6.1 Features (`ml/features.py`)

`build_feature_matrix(db)` returns a DataFrame where each row = one (player, gameweek) pair with engineered features and a `target` column (next-GW total_points).

**Feature groups (~50 columns):**

1. **Rolling 3-game averages** of all score components + key stats (points, category scores, minutes, goals, assists, xG, xA, influence, creativity, threat, ICT, BPS).
2. **Rolling 5-game averages** of the same.
3. **Expanding season averages** of score components.
4. **Context features:**
   - `was_home` (1/0)
   - `opponent_strength` — avg goals conceded by the opponent this season (computed from Fixture table)
   - `price`
   - `value_ratio` — `total_points / price`
   - `minutes_trend` — 3-game minutes avg − 5-game minutes avg (captures rotation / role changes)
5. **Position one-hot** — `pos_GK, pos_DEF, pos_MID, pos_FWD`

Only rows with `minutes_played > 0` are kept. Rows with no target (last GW for each player) are dropped.

### 6.2 Model

`RandomForestRegressor(n_estimators=100, max_depth=12, min_samples_leaf=5, random_state=42, n_jobs=-1)`

### 6.3 Validation — Walk-Forward

`walk_forward_validate(df, min_train_gws=10)`:
1. Start with GWs 1..10 as train, GW 11 as test.
2. Fit model, predict, collect predictions + actuals.
3. Slide: GWs 1..11 train → GW 12 test. And so on.

Then train the final model on ALL available data and persist to `backend/ml/models/model.joblib`. Report saved to `report.json`.

**Most recent report (after ~33 GWs of data):**
- MAE: **2.46**
- RMSE: **3.32**
- R²: **0.08**
- Samples trained: 9,100
- Samples tested: 5,730

**Top feature importances:**
1. Season-average total score (0.12)
2. Rolling 3-game minutes played (0.07)
3. Rolling 3-game total score / "recent form" (0.05)
4. Price (0.05)
5. Value ratio (0.03)

The R² is modest — fantasy football scoring is genuinely high-variance (single-game goals + bonus points create a noisy signal). The model still captures meaningful trends and provides a useful ranking signal when combined with rule-based scoring.

### 6.4 Recommendation Generation (`pipeline/generate_recommendations.py`)

Hybrid two-layer approach:

**Layer 1 — Rule-based score:**
```
rule_score = 0.35 * form_3gw
           + 0.25 * season_avg
           + 0.20 * fixture_score      (opponent_strength / 3.0 * 10, capped at 10)
           + 0.20 * min(value_ratio * 2, 10)
```
`form_3gw` = avg total_points over most recent 3 GWs.

**Layer 2 — ML predicted score:** inference with the trained Random Forest.

**Final recommendation score:**
```
final = 0.4 * rule_score + 0.6 * ml_predicted_score
```

Results stored in `recommendations` table tagged with the current gameweek. Explanation JSON lists top contributing factors.

### 6.5 Commands
```bash
PYTHONPATH=. python -m backend.ml.train                       # train + save model
PYTHONPATH=. python -m backend.pipeline.generate_recommendations  # generate picks for current GW
```

---

## 7. REST API Reference

Base URL (dev): `http://localhost:8000`
Auto-generated docs: `http://localhost:8000/docs` (Swagger) and `/redoc`.

### `/api/players` (router: `players.py`)
| Method | Path | Purpose | Key params |
|--------|------|---------|-----------|
| GET | `/api/players` | Paginated list | `position, team_id, search, sort_by (name/price/position/score), limit, offset` |
| GET | `/api/players/{id}` | Single player | — |

### `/api/scores` (router: `scores.py`)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/scores/leaderboard` | Season-long leaderboard (by total_points) |
| GET | `/api/scores/player/{id}` | Gameweek-by-gameweek scores for one player |
| GET | `/api/scores/team-of-the-week?gameweek=N` | Best XI from actual GW points (not ML) |

### `/api/team` (router: `team.py`) — single-user squad
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/team` | Current squad + budget + captain |
| POST | `/api/team/players` `{player_id}` | Add to squad (validates 15-max, £100m budget, 3-per-real-team) |
| DELETE | `/api/team/players/{id}` | Remove + refund price |
| PUT | `/api/team/captain/{id}` | Set captain (unsets previous) |

Errors are raised as `TeamError` (400 responses with `detail`).

### `/api/recommendations` (router: `recommendations.py`)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/recommendations?position=…&limit=…` | Ranked picks for current GW |
| GET | `/api/recommendations/team-of-the-week` | AI-predicted best XI (1-4-4-2) using recommendation scores — includes `photo_url` and `team_logo_url` |

Falls back to the latest gameweek that actually has recommendations if the current GW has none yet.

### `/api/gameweeks` (router: `gameweeks.py`)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/gameweeks/current` | `{current, next}` GW info; `current` includes `team_points` for user's squad |
| GET | `/api/gameweeks/list` | All 38 GWs with status |
| GET | `/api/gameweeks/{N}/fixtures` | Fixtures for GW N with team badges + scores |
| GET | `/api/gameweeks/team-points?gameweek=N` | Per-player breakdown of user's team points for GW N (captain doubled) |
| GET | `/api/gameweeks/player/{id}/upcoming?limit=5` | Next N unplayed fixtures for a player's team |
| GET | `/api/gameweeks/player/{id}/form` | Last 5 GWs' total_points for one player (for chart) |

### `/api/stats` (router: `stats.py`)
| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/stats/top?stat=…&position=…&limit=…` | Season-total leaders by stat |

**Allowed `stat` values:** `goals, assists, clean_sheet, saves, recoveries, tackles, creativity, threat, minutes_played, bps, yellow_cards, red_cards`.

Returns `[{player_id, player_name, position, photo_url, team_name, team_short_name, team_logo_url, stat_value}]`. `clean_sheet` is cast from bool → int before summing.

---

## 8. Frontend Architecture

### 8.1 App shell (`App.jsx`)
- Sticky top nav with logo, page links, live GW badge (fetches `/api/gameweeks/current` on mount).
- GW badge shows `GW N` + "FINAL" when finished, or the next-GW deadline.
- Routes: `/`, `/players`, `/players/:id`, `/my-team`, `/recommendations`, `/fixtures`, `/rules`.

### 8.2 Pages

**`Dashboard.jsx`** — home
- GW status panel (deadline countdown, team weekly points)
- **AI Team of the Week** rendered as a pitch formation via `<PitchView>` (1-4-4-2)
- Season leaderboard snippet
- Links to deeper pages

**`Players.jsx`** — player database
- Top section: six horizontally-scrollable **Top Stats cards** (Top Scorers, Top Assists, Clean Sheets, Top Saves, Most Creative, Biggest Threat). Each card shows 10 by default, "Show More" expands to a grid of 20. Cards have player photo, club badge overlay, gold rank badge (top 3) or purple (4+), truncated first-last name.
- Filters bar: search, position tabs (All/GK/DEF/MID/FWD), sort dropdown (Name/Points/Price/Position).
- Main player table with photo circle, team badge, position pill, price, total points.
- Clicking a player → `/players/:id`.

**`PlayerDetail.jsx`** — one player
- Header with big photo, team badge, name, position, price, season totals.
- Form chart (last 5 GWs, recharts line)
- Upcoming fixtures with opponent badges + H/A
- Radar chart of category scores
- Raw stat tables

**`MyTeam.jsx`** — interactive pitch
- 1-4-4-2-style formation, `max-width: 620px` centred.
- `.pitch-player-circle` (62×62, `overflow: hidden`) shows player photo or 3-letter name fallback.
- Click a player → MUI `Popover` with photo, total pts, price, actions (Set Captain, Remove, View Full Stats link).
- Captain badge (gold, with glow) positioned as sibling of the circle so `overflow: hidden` doesn't clip it.
- Team badge (18×18) overlay bottom-left.
- Empty slots show + icon, clicking opens the add-player flow.

**`Recommendations.jsx`** — AI picks
- Ranked list with explanations (top factors from ML feature importances).
- Filterable by position.

**`Fixtures.jsx`** — per-gameweek fixtures
- GW navigator (38 clickable buttons + prev/next arrows). Initial GW fetched from `/api/gameweeks/current` instead of hardcoded.
- Fixtures grouped by match date, showing home badge, score/kickoff time, away badge.
- GW info bar with deadline or "Completed" pill, avg score, highest score.

**`ScoringRules.jsx`** — methodology explainer
- Position weight tables, extra-points rules, examples.

### 8.3 Reusable components
- **`PitchView.jsx`** — read-only pitch for AI TOTW. Props: `players[], title, subtitle, pointsKey='total_points', linkToPlayer=true`. Renders 1-4-4-2 with photos, team badge overlays, points pill, name pill. `max-width: 520px`. 3-letter fallback when no photo.

### 8.4 API client (`api/client.js`)
Axios instance with `baseURL: http://localhost:8000`. All backend calls are thin wrappers returning `r.data`:

`getPlayers, getPlayer, getLeaderboard, getPlayerScores, getTeam, addPlayerToTeam, removePlayerFromTeam, setCaptain, getRecommendations, getTeamOfTheWeek, getCurrentGameweek, getGameweekFixtures, getTeamGameweekPoints, getPlayerUpcoming, getPlayerForm, getTopStats, getAiTeamOfTheWeek`.

### 8.5 Design System (`index.css`)
- Dark theme, navy-to-purple gradient background.
- CSS custom properties: `--bg-card`, `--bg-surface`, `--border-subtle`, `--text-secondary`, `--text-muted`, `--radius-md`, `--radius-lg`, plus per-position colours (`--pos-gk` #f59e0b, `--pos-def` #3b82f6, `--pos-mid` #8b5cf6, `--pos-fwd` #ef4444).
- Fonts: **Sora** (headings), **JetBrains Mono** (numbers), default sans for body.
- Fade-in animations with staggered delays (`.fade-in .stagger-1 .stagger-2 …`).
- Pitch CSS: green gradient stripes, halfway line, centre circle, player circles, captain badge with golden glow.

---

## 9. Data Pipelines (Operational Workflows)

All runnable from the `fantasy-football/` root with the venv activated.

### 9.1 Full fresh import (first-time setup or full refresh)
```bash
PYTHONPATH=. python -m backend.pipeline.fetch_data
```
What it does:
1. Fetches `/bootstrap-static/` (teams, players, GWs).
2. Fetches `/fixtures/`.
3. Imports teams (with PL badge URLs via team `code`).
4. Imports gameweeks (flags, deadlines, scores).
5. Imports players with **parallel photo URL validation** (30 threads HEAD-request each `p{code}.png`; stores URL only if 200, else `null`). This is important because ~287/825 players have no photo on the PL CDN.
6. Imports fixtures.
7. Fetches per-player history via `/element-summary/{id}/` — **one request per player**, ~825 total, rate-limited at 0.3s between calls. Takes several minutes.

### 9.2 Fast incremental GW refresh (for a new GW)
For just adding one new gameweek's stats without the slow per-player loop, use the **live endpoint trick**: `/api/event/{gw}/live/` returns all players' stats for one GW in a single call. See the one-off script used in the conversation history to hydrate missing GWs.

### 9.3 Compute scores (after any stats import)
```bash
PYTHONPATH=. python -m backend.pipeline.compute_scores
```
Reads `player_gameweek_raw_stats`, writes `player_gameweek_scores`. Required before the ML pipeline or any leaderboard can be fresh.

### 9.4 Train ML model
```bash
PYTHONPATH=. python -m backend.ml.train
```
Walk-forward validation + fit final model. Writes `backend/ml/models/model.joblib` and `report.json`.

### 9.5 Generate recommendations
```bash
PYTHONPATH=. python -m backend.pipeline.generate_recommendations
```
Combines rule-based scoring with ML inference, writes to the `recommendations` table for the current gameweek. Delete + re-insert per GW.

### 9.6 Running the app
```bash
# backend
cd fantasy-football
PYTHONPATH=. uvicorn backend.app.main:app --reload --port 8000

# frontend (separate terminal)
cd fantasy-football/frontend
npm install
npm run dev    # serves http://localhost:5173
```

### 9.7 Typical weekly refresh cycle
1. Run `fetch_data.py` (or a live-endpoint script for speed) to pull latest stats.
2. Run `compute_scores.py` so the new GW has computed `PlayerGameweekScore` rows.
3. Run `generate_recommendations.py` to refresh AI picks for the new current GW.
4. The frontend auto-picks up everything on next page load.

---

## 10. Configuration & Environment

### `.env` (copy from `.env.example`)
```
DATABASE_URL=sqlite:///./fantasy_football.db
API_HOST=0.0.0.0
API_PORT=8000
DEBUG=True
LEAGUE=ENG-Premier League
SEASON=2024-2025
```
(Season label is the internal tag; actual data reflects the currently-live PL season.)

### CORS
Backend allows `http://localhost:5173` (Vite dev). Production would need this widened in `main.py`.

---

## 11. Known Data Quirks & Design Decisions

1. **~287/825 players have no photo on the PL CDN** (returns 403 Forbidden). Pipeline validates URLs at import time and stores `null` for broken ones; frontend shows initials/last-name-abbreviation fallback. There is no alternative free source that covers all 825 players — this is a data availability limitation of the PL CDN, not a code bug.
2. **`gameweek.season` field is a static config label**, not derived from the live data. The actual data reflects whichever season the FPL API is currently serving.
3. **R² of 0.08 is expected** for single-GW point prediction. Fantasy football has huge variance per GW (bonus points, clean sheets, single-shot goals). The model's real value is in ranking, not absolute prediction.
4. **Recommendations only exist for the GW they were generated for.** The AI-TOTW endpoint falls back to the latest GW with recommendations, so the UI always renders something even if the pipeline hasn't been re-run for the current GW.
5. **Walk-forward validation starts at GW 11** (min_train_gws=10). Early-season predictions are inherently weaker.
6. **Category normalization is per-position**, then total scores are re-normalized *across* positions to prevent systematic over-scoring of specialists (GKs would otherwise dominate because their single dominant category — goalkeeping — hits the max more often than the seven-way blend of a striker).
7. **`Recommendation` table is wiped + re-inserted per GW** — there's no historical record of past predictions. Could be added if you want to track model accuracy over time.
8. **Single-user mode.** There's one `UserTeam` row ever. Multi-user auth would require adding `users` + JWT + per-team ownership.
9. **Alembic exists but migrations aren't actively used** — `Base.metadata.create_all` on app boot handles the schema. Fine for solo dev; for production, proper migrations should be re-adopted.

---

## 12. Useful Invariants (for fast Q&A)

- Every player has a row in `players` (825). Every played GW creates a row in both `player_gameweek_raw_stats` and `player_gameweek_scores`.
- `total_points = fpl_points + extra_points` — this is the canonical "points" number displayed everywhere in the UI.
- `total_score` is a separate 0–10 float used by the radar chart and the ML target-relevant feature engineering, *not* the same thing as `total_points`.
- Captain = doubled `total_points` when computing weekly team scores.
- Squad rules: 15 players, £100m budget, ≤3 from the same real Premier League club.
- Pitch formation in UI is 1-4-4-2 (1 GK, 4 DEF, 4 MID, 2 FWD) for simplicity, chosen even if the user's squad could theoretically pick a different shape.
- Position codes are always one of `GK, DEF, MID, FWD`. The finer-grained `DM/AM` distinction lives in the weights dict but isn't populated on most players.

---

## 13. Academic Framing (for the report / viva)

**Contribution claim.** A position-aware, category-weighted scoring system augmented with threshold-based "glue-player" bonuses, combined with a hybrid rule-based + Random-Forest recommendation engine. The system explicitly addresses the attacker-bias failure mode of traditional fantasy scoring (FPL) by:
1. Normalizing category scores *within* a player's position group.
2. Using position-specific weight profiles.
3. Applying a second cross-position z-score normalization to prevent systematic role-based inflation.
4. Adding threshold bonuses derived from empirical p90/p95 statistics — not arbitrary constants.
5. Using walk-forward validation to report honest out-of-sample ML performance.

**Evaluation.** Backend computes both the custom score AND the traditional FPL score for every player-GW, so head-to-head comparisons are trivial to generate. The player database and top-stats API make it easy to identify the kinds of defensive/midfield players the custom system uplifts vs. FPL.

**Reproducibility.** All source code is in the repo; the entire database can be rebuilt from the FPL API with the pipeline scripts; the ML training is deterministic (`random_state=42`); model and report are committed artifacts.

---

## 14. Quick Reference Cheat Sheet

- **Start backend:** `PYTHONPATH=. uvicorn backend.app.main:app --reload --port 8000`
- **Start frontend:** `cd frontend && npm run dev` → http://localhost:5173
- **Full data refresh:** `PYTHONPATH=. python -m backend.pipeline.fetch_data` (slow, ~5 min)
- **Score computation:** `PYTHONPATH=. python -m backend.pipeline.compute_scores`
- **Train ML:** `PYTHONPATH=. python -m backend.ml.train`
- **Generate picks:** `PYTHONPATH=. python -m backend.pipeline.generate_recommendations`
- **Swagger UI:** http://localhost:8000/docs
- **DB file:** `./fantasy_football.db` (SQLite — use DB Browser / DBeaver / `sqlite3` CLI to inspect)
- **ML model:** `backend/ml/models/model.joblib`
- **Current season:** 2025/26 Premier League — GW33 is current as of 2026-04-22.
