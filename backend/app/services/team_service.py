from sqlalchemy.orm import Session, joinedload

from backend.app.models.player import Player
from backend.app.models.user_team import UserTeam, UserTeamPlayer


class TeamError(Exception):
    """Custom error for team validation failures."""

    def __init__(self, message: str):
        self.message = message


MAX_SQUAD_SIZE = 15
MAX_PER_REAL_TEAM = 3
STARTING_BUDGET = 100.0


def get_or_create_team(db: Session) -> UserTeam:
    """Get the user's team, or create one if it doesn't exist."""
    team = (
        db.query(UserTeam)
        .options(
            joinedload(UserTeam.players).joinedload(UserTeamPlayer.player).joinedload(Player.team)
        )
        .first()
    )
    if not team:
        team = UserTeam(name="My Team", budget_remaining=STARTING_BUDGET)
        db.add(team)
        db.commit()
        db.refresh(team)
    return team


def add_player_to_team(db: Session, player_id: int) -> UserTeam:
    """Add a player to the user's squad with full validation."""
    team = get_or_create_team(db)
    player = db.query(Player).options(joinedload(Player.team)).filter(Player.id == player_id).first()

    if not player:
        raise TeamError("Player not found.")

    if not player.is_available:
        raise TeamError("This player is currently unavailable.")

    # Already in squad?
    existing_ids = {tp.player_id for tp in team.players}
    if player_id in existing_ids:
        raise TeamError("Player is already in your squad.")

    # Squad size limit
    if len(team.players) >= MAX_SQUAD_SIZE:
        raise TeamError(f"Squad is full ({MAX_SQUAD_SIZE} players max).")

    # Budget check
    if player.price > team.budget_remaining:
        raise TeamError(
            f"Insufficient budget. Need {player.price:.1f}m but only {team.budget_remaining:.1f}m remaining."
        )

    # Max from same real team
    same_team_count = sum(1 for tp in team.players if tp.player.team_id == player.team_id)
    if same_team_count >= MAX_PER_REAL_TEAM:
        raise TeamError(
            f"Already have {MAX_PER_REAL_TEAM} players from {player.team.name}."
        )

    # All checks passed — add player
    team_player = UserTeamPlayer(user_team_id=team.id, player_id=player_id)
    db.add(team_player)
    team.budget_remaining -= player.price
    db.commit()

    # Re-fetch with relationships loaded
    return get_or_create_team(db)


def remove_player_from_team(db: Session, player_id: int) -> UserTeam:
    """Remove a player from the squad and refund their price."""
    team = get_or_create_team(db)

    team_player = (
        db.query(UserTeamPlayer)
        .filter(
            UserTeamPlayer.user_team_id == team.id,
            UserTeamPlayer.player_id == player_id,
        )
        .first()
    )
    if not team_player:
        raise TeamError("Player is not in your squad.")

    player = db.query(Player).filter(Player.id == player_id).first()
    team.budget_remaining += player.price

    db.delete(team_player)
    db.commit()

    return get_or_create_team(db)


def set_captain(db: Session, player_id: int) -> UserTeam:
    """Set a player as captain (unsets the previous captain)."""
    team = get_or_create_team(db)

    # Verify player is in squad
    target = None
    for tp in team.players:
        if tp.player_id == player_id:
            target = tp
        tp.is_captain = False  # Clear all first

    if not target:
        raise TeamError("Player is not in your squad.")

    target.is_captain = True
    db.commit()

    return get_or_create_team(db)
