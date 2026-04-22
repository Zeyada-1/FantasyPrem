"""Data pipeline: Fetch player data from the official FPL API and store in the database.

Usage:
    cd fantasy-football
    PYTHONPATH=. python -m backend.pipeline.fetch_data

This fetches:
    1. All 20 Premier League teams
    2. All ~825 players with season stats
    3. All 38 gameweeks
    4. Per-gameweek stats for every player (for scoring engine)
    5. Fixtures
"""

import sys
import time
from concurrent.futures import ThreadPoolExecutor

import requests
from sqlalchemy.orm import Session

from backend.app.database import Base, SessionLocal, engine
from backend.app.models.fixture import Fixture
from backend.app.models.gameweek import Gameweek
from backend.app.models.player import Player
from backend.app.models.stats import PlayerGameweekRawStats
from backend.app.models.team import Team

FPL_BASE = "https://fantasy.premierleague.com/api"
PHOTO_BASE = "https://resources.premierleague.com/premierleague/photos/players/110x140"

POSITION_MAP = {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}


def fetch_bootstrap() -> dict:
    """Fetch the main FPL bootstrap data (teams, players, gameweeks)."""
    print("Fetching bootstrap data from FPL API...")
    r = requests.get(f"{FPL_BASE}/bootstrap-static/")
    r.raise_for_status()
    data = r.json()
    print(
        f"  Got {len(data['teams'])} teams, "
        f"{len(data['elements'])} players, "
        f"{len(data['events'])} gameweeks"
    )
    return data


def fetch_player_history(player_fpl_id: int) -> list[dict]:
    """Fetch per-gameweek history for a single player."""
    r = requests.get(f"{FPL_BASE}/element-summary/{player_fpl_id}/")
    r.raise_for_status()
    return r.json()["history"]


def fetch_fixtures() -> list[dict]:
    """Fetch all fixtures for the season."""
    print("Fetching fixtures...")
    r = requests.get(f"{FPL_BASE}/fixtures/")
    r.raise_for_status()
    fixtures = r.json()
    print(f"  Got {len(fixtures)} fixtures")
    return fixtures


def import_teams(db: Session, teams_data: list[dict]) -> dict[int, int]:
    """Import teams. Returns mapping of FPL team ID -> DB team ID."""
    print("Importing teams...")
    fpl_to_db = {}

    for t in teams_data:
        code = t.get("code")
        logo_url = f"https://resources.premierleague.com/premierleague/badges/70/t{code}.png" if code else None

        team = db.query(Team).filter(Team.name == t["name"]).first()
        if not team:
            team = Team(
                name=t["name"],
                short_name=t["short_name"],
                league="Premier League",
                logo_url=logo_url,
            )
            db.add(team)
            db.flush()
        else:
            if logo_url and not team.logo_url:
                team.logo_url = logo_url
        fpl_to_db[t["id"]] = team.id

    db.commit()
    print(f"  Imported {len(fpl_to_db)} teams")
    return fpl_to_db


def import_gameweeks(db: Session, events_data: list[dict]) -> dict[int, int]:
    """Import gameweeks. Returns mapping of GW number -> DB gameweek ID."""
    print("Importing gameweeks...")
    gw_map = {}

    for ev in events_data:
        gw = db.query(Gameweek).filter(Gameweek.number == ev["id"]).first()
        if not gw:
            gw = Gameweek(
                number=ev["id"],
                season="2024-2025",
                is_current=ev.get("is_current", False),
            )
            db.add(gw)
            db.flush()

        gw.is_current = ev.get("is_current", False)
        gw.is_next = ev.get("is_next", False)
        gw.finished = ev.get("finished", False)
        gw.deadline_time = ev.get("deadline_time")
        gw.average_score = ev.get("average_entry_score")
        gw.highest_score = ev.get("highest_score")
        gw_map[ev["id"]] = gw.id

    db.commit()
    print(f"  Imported {len(gw_map)} gameweeks")
    return gw_map


def _validate_photo_urls(elements_data: list[dict]) -> dict[int, str | None]:
    """Check which player photo URLs are reachable. Returns code -> url or None."""
    def _check(el):
        code = el.get("code")
        if not code:
            return (el["id"], None)
        url = f"{PHOTO_BASE}/p{code}.png"
        try:
            r = requests.head(url, timeout=5)
            return (el["id"], url if r.status_code == 200 else None)
        except Exception:
            return (el["id"], None)

    print("  Validating player photo URLs (parallel)...")
    with ThreadPoolExecutor(max_workers=30) as pool:
        results = dict(pool.map(_check, elements_data))
    valid = sum(1 for v in results.values() if v)
    print(f"  {valid}/{len(results)} player photos available")
    return results


def import_players(
    db: Session,
    elements_data: list[dict],
    team_map: dict[int, int],
) -> dict[int, int]:
    """Import players. Returns mapping of FPL element ID -> DB player ID."""
    print("Importing players...")
    player_map = {}

    # Validate photo URLs in bulk before DB operations
    photo_map = _validate_photo_urls(elements_data)

    for el in elements_data:
        name = f"{el['first_name']} {el['second_name']}"
        position = POSITION_MAP.get(el["element_type"], "MID")
        db_team_id = team_map.get(el["team"])
        if not db_team_id:
            continue

        player = db.query(Player).filter(
            Player.name == name, Player.team_id == db_team_id
        ).first()

        # Extract availability detail from FPL API
        fpl_status = el.get("status", "a")
        news_text = el.get("news", None) or None
        chance = el.get("chance_of_playing_next_round")
        photo_url = photo_map.get(el["id"])

        if not player:
            player = Player(
                name=name,
                team_id=db_team_id,
                position=position,
                price=el["now_cost"] / 10.0,  # FPL stores price * 10
                is_available=fpl_status == "a",
                status=fpl_status,
                news=news_text,
                chance_of_playing=chance,
                photo_url=photo_url,
            )
            db.add(player)
            db.flush()
        else:
            player.price = el["now_cost"] / 10.0
            player.is_available = fpl_status == "a"
            player.position = position
            player.status = fpl_status
            player.news = news_text
            player.chance_of_playing = chance
            player.photo_url = photo_url

        player_map[el["id"]] = player.id

    db.commit()
    print(f"  Imported {len(player_map)} players")
    return player_map


def import_fixtures(
    db: Session,
    fixtures_data: list[dict],
    team_map: dict[int, int],
    gw_map: dict[int, int],
):
    """Import fixtures."""
    print("Importing fixtures...")
    count = 0

    for f in fixtures_data:
        gw_num = f.get("event")
        if not gw_num or gw_num not in gw_map:
            continue

        home_id = team_map.get(f["team_h"])
        away_id = team_map.get(f["team_a"])
        if not home_id or not away_id:
            continue

        existing = db.query(Fixture).filter(
            Fixture.gameweek_id == gw_map[gw_num],
            Fixture.home_team_id == home_id,
            Fixture.away_team_id == away_id,
        ).first()

        if not existing:
            fixture = Fixture(
                gameweek_id=gw_map[gw_num],
                home_team_id=home_id,
                away_team_id=away_id,
                home_score=f.get("team_h_score"),
                away_score=f.get("team_a_score"),
                played=f.get("finished", False),
                kickoff_time=f.get("kickoff_time"),
            )
            db.add(fixture)
            count += 1
        else:
            existing.home_score = f.get("team_h_score")
            existing.away_score = f.get("team_a_score")
            existing.played = f.get("finished", False)
            existing.kickoff_time = f.get("kickoff_time")

    db.commit()
    print(f"  Imported {count} new fixtures")


def import_player_histories(
    db: Session,
    elements_data: list[dict],
    player_map: dict[int, int],
    gw_map: dict[int, int],
    team_map: dict[int, int],
):
    """Fetch and import per-gameweek stats for all players.

    This makes one API call per player, so it takes a while (~825 requests).
    Rate-limited to avoid being blocked.
    """
    total = len(elements_data)
    imported = 0
    skipped = 0

    print(f"Importing per-gameweek stats for {total} players...")
    print("  (This will take a few minutes due to API rate limiting)")

    for i, el in enumerate(elements_data):
        fpl_id = el["id"]
        db_player_id = player_map.get(fpl_id)
        if not db_player_id:
            continue

        # Skip players with 0 minutes (never played)
        if el.get("minutes", 0) == 0:
            skipped += 1
            continue

        try:
            history = fetch_player_history(fpl_id)
        except Exception as e:
            print(f"  Warning: Failed to fetch history for player {fpl_id}: {e}")
            continue

        for gw_data in history:
            gw_num = gw_data["round"]
            gw_db_id = gw_map.get(gw_num)
            if not gw_db_id:
                continue

            # Check if already imported
            existing = db.query(PlayerGameweekRawStats).filter(
                PlayerGameweekRawStats.player_id == db_player_id,
                PlayerGameweekRawStats.gameweek_id == gw_db_id,
            ).first()

            if existing:
                continue

            stat = PlayerGameweekRawStats(
                player_id=db_player_id,
                gameweek_id=gw_db_id,
                minutes_played=gw_data.get("minutes", 0),
                starts=gw_data.get("starts", 0),
                goals=gw_data.get("goals_scored", 0),
                assists=gw_data.get("assists", 0),
                xg=float(gw_data.get("expected_goals", 0)),
                xa=float(gw_data.get("expected_assists", 0)),
                xgi=float(gw_data.get("expected_goal_involvements", 0)),
                tackles=gw_data.get("tackles", 0),
                clearances_blocks_interceptions=gw_data.get(
                    "clearances_blocks_interceptions", 0
                ),
                recoveries=gw_data.get("recoveries", 0),
                defensive_contribution=gw_data.get("defensive_contribution", 0),
                influence=float(gw_data.get("influence", 0)),
                creativity=float(gw_data.get("creativity", 0)),
                threat=float(gw_data.get("threat", 0)),
                ict_index=float(gw_data.get("ict_index", 0)),
                yellow_cards=gw_data.get("yellow_cards", 0),
                red_cards=gw_data.get("red_cards", 0),
                saves=gw_data.get("saves", 0),
                clean_sheet=bool(gw_data.get("clean_sheets", 0)),
                goals_conceded=gw_data.get("goals_conceded", 0),
                penalties_saved=gw_data.get("penalties_saved", 0),
                xg_conceded=float(gw_data.get("expected_goals_conceded", 0)),
                was_home=gw_data.get("was_home", False),
                opponent_team_id=team_map.get(gw_data.get("opponent_team")),
                fpl_total_points=gw_data.get("total_points", 0),
                bps=gw_data.get("bps", 0),
                bonus=gw_data.get("bonus", 0),
            )
            db.add(stat)
            imported += 1

        # Commit every 50 players to avoid huge transactions
        if (i + 1) % 50 == 0:
            db.commit()
            print(f"  Progress: {i + 1}/{total} players processed...")

        # Rate limiting: small delay between requests
        time.sleep(0.3)

    db.commit()
    print(f"  Imported {imported} gameweek stat records (skipped {skipped} players with 0 mins)")


def main():
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)

    # Fetch all data from FPL API
    bootstrap = fetch_bootstrap()
    fixtures_data = fetch_fixtures()

    db = SessionLocal()
    try:
        # Import in order (teams first, then players, then stats)
        team_map = import_teams(db, bootstrap["teams"])
        gw_map = import_gameweeks(db, bootstrap["events"])
        player_map = import_players(db, bootstrap["elements"], team_map)
        import_fixtures(db, fixtures_data, team_map, gw_map)
        import_player_histories(
            db, bootstrap["elements"], player_map, gw_map, team_map
        )

        # Summary
        player_count = db.query(Player).count()
        stats_count = db.query(PlayerGameweekRawStats).count()
        print()
        print("=" * 50)
        print("DATA IMPORT COMPLETE")
        print(f"  Teams:          {db.query(Team).count()}")
        print(f"  Players:        {player_count}")
        print(f"  Gameweeks:      {db.query(Gameweek).count()}")
        print(f"  Fixtures:       {db.query(Fixture).count()}")
        print(f"  Stat records:   {stats_count}")
        print("=" * 50)

    finally:
        db.close()


if __name__ == "__main__":
    main()
