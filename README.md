# FantasyXI

This is the code for my final year project, FantasyXI. It is a fantasy football platform built around the 2025/26 Premier League season, with a custom scoring system that rewards defensive and creative contributions and a hybrid machine learning recommendation engine. The full project report covers what it does and why in more detail. This file is just here to help you run it.

## What's in the repo

The backend is a FastAPI application with a SQLite database, accessed through SQLAlchemy. The frontend is a React app built with Vite. There are also a few Python scripts under `backend/pipeline/` and `backend/ml/` that fetch data from the official FPL API, run the scoring engine, train the model, and produce the next gameweek's recommendations.

A small overview of the folder structure:

- `backend/app/` is the FastAPI application: routers, services, models, schemas
- `backend/ml/` is the feature engineering, model training, and prediction code
- `backend/pipeline/` has the three scripts that update the database from the FPL API
- `backend/scoring/` is the scoring engine and the position weight profiles
- `frontend/src/pages/` is the seven pages of the React app
- `frontend/src/components/` has shared components

## Running the backend

Open a terminal at the `fantasy-football` folder.

The first time you set it up, create a Python virtual environment and install the dependencies:

```
python -m venv .venv
.\.venv\Scripts\activate
pip install -r backend/requirements.txt
```

The pip install takes a minute or two.

Then to start the API server:

```
$env:PYTHONPATH="."
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --port 8000
```


## Running the frontend

Open a second terminal at the `fantasy-football/frontend` folder.

The first time you set it up:

```
npm install
```

Then

```
npm run dev
```


## What to click

When the page loads you are on the Dashboard. The navigation bar across the top has:

- Dashboard, with the AI Team of the Week and a quick overview of the current gameweek
- Fixtures, where you can scroll through gameweeks and see results or upcoming matches
- Players, which lets you search and filter the whole player database
- My Team, where you can build a 15-player squad under the FPL rules (100m budget, 3 per club, position limits)
- AI Picks, which is the ranked recommendations for the next gameweek
- Rules, which documents how the scoring and bonus point system works

Clicking a player anywhere in the app takes you to their detail page, which has the radar chart and the per-gameweek history.

## Refreshing the data after a gameweek

If you want to bring the database up to date with the live FPL API, run the pipeline scripts in order from the project root with the virtual environment active:

```
$env:PYTHONPATH="."
.\.venv\Scripts\python.exe -m backend.pipeline.fetch_data
.\.venv\Scripts\python.exe -m backend.pipeline.compute_scores
.\.venv\Scripts\python.exe -m backend.ml.train
.\.venv\Scripts\python.exe -m backend.pipeline.generate_recommendations
```

The first script takes around five minutes. You only need to do this if you want fresher data than what is in the bundled database.


That is all. The report covers everything else about the design, methodology, and evaluation.
