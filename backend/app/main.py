from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config import settings
from backend.app.database import Base, engine
from backend.app.routers import gameweeks, players, recommendations, scores, stats, team

# Create all tables (will use Alembic migrations later)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Fantasy Football — Advanced Scoring",
    description=(
        "A fantasy football platform with position-aware scoring "
        "and AI-powered player recommendations."
    ),
    version="0.1.0",
)

# Allow the React frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(players.router)
app.include_router(scores.router)
app.include_router(team.router)
app.include_router(recommendations.router)
app.include_router(gameweeks.router)
app.include_router(stats.router)


@app.get("/")
def root():
    return {
        "message": "Fantasy Football API",
        "docs": "/docs",
        "league": settings.league,
        "season": settings.season,
    }
