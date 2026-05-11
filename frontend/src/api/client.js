import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

// Players
export const getPlayers = (params = {}) =>
  api.get("/api/players", { params }).then((r) => r.data);

export const getPlayer = (id) =>
  api.get(`/api/players/${id}`).then((r) => r.data);

// Scores
export const getLeaderboard = (params = {}) =>
  api.get("/api/scores/leaderboard", { params }).then((r) => r.data);

export const getPlayerScores = (id) =>
  api.get(`/api/scores/player/${id}`).then((r) => r.data);

// Team
export const getTeam = () => api.get("/api/team").then((r) => r.data);

export const addPlayerToTeam = (playerId) =>
  api.post("/api/team/players", { player_id: playerId }).then((r) => r.data);

export const removePlayerFromTeam = (playerId) =>
  api.delete(`/api/team/players/${playerId}`).then((r) => r.data);

export const setCaptain = (playerId) =>
  api.put(`/api/team/captain/${playerId}`).then((r) => r.data);

// Recommendations
export const getRecommendations = (params = {}) =>
  api.get("/api/recommendations", { params }).then((r) => r.data);

// Team of the Week
export const getTeamOfTheWeek = (gameweek) =>
  api.get("/api/scores/team-of-the-week", { params: { gameweek } }).then((r) => r.data);

// Gameweeks
export const getCurrentGameweek = () =>
  api.get("/api/gameweeks/current").then((r) => r.data);

export const getGameweekFixtures = (gwNumber) =>
  api.get(`/api/gameweeks/${gwNumber}/fixtures`).then((r) => r.data);

export const getTeamGameweekPoints = (gameweek) =>
  api.get("/api/gameweeks/team-points", { params: { gameweek } }).then((r) => r.data);

export const getPlayerUpcoming = (playerId) =>
  api.get(`/api/gameweeks/player/${playerId}/upcoming`).then((r) => r.data);

export const getPlayerForm = (playerId) =>
  api.get(`/api/gameweeks/player/${playerId}/form`).then((r) => r.data);

// Top Stats
export const getTopStats = (stat, params = {}) =>
  api.get("/api/stats/top", { params: { stat, ...params } }).then((r) => r.data);

// AI Team of the Week
export const getAiTeamOfTheWeek = () =>
  api.get("/api/recommendations/team-of-the-week").then((r) => r.data);

// Model info (training metrics + backtest aggregates)
export const getModelInfo = () =>
  api.get("/api/recommendations/model-info").then((r) => r.data);

export default api;
