from pydantic import BaseModel

from backend.app.schemas.player import PlayerOut


class UserTeamPlayerOut(BaseModel):
    player: PlayerOut
    is_captain: bool
    is_benched: bool
    position_slot: int

    class Config:
        from_attributes = True


class UserTeamOut(BaseModel):
    id: int
    name: str
    budget_remaining: float
    players: list[UserTeamPlayerOut]
    squad_size: int = 0

    class Config:
        from_attributes = True


class AddPlayerRequest(BaseModel):
    player_id: int


class UpdateFormationRequest(BaseModel):
    """Maps player_id -> {is_benched, position_slot}."""
    formation: dict[int, dict]
