from pydantic import BaseModel


class TeamOut(BaseModel):
    id: int
    name: str
    short_name: str
    logo_url: str | None = None

    class Config:
        from_attributes = True


class PlayerOut(BaseModel):
    id: int
    name: str
    team: TeamOut
    position: str
    detailed_position: str | None
    price: float
    is_available: bool
    photo_url: str | None = None
    total_points: int | None = None
    avg_points: float | None = None
    status: str = "a"
    news: str | None = None
    chance_of_playing: int | None = None

    class Config:
        from_attributes = True


class PlayerListOut(BaseModel):
    players: list[PlayerOut]
    total: int
