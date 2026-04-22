import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Typography,
  CircularProgress,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { getRecommendations } from "../api/client";

const positionColors = {
  GK: "var(--pos-gk)",
  DEF: "var(--pos-def)",
  MID: "var(--pos-mid)",
  FWD: "var(--pos-fwd)",
};

const positionLabels = {
  GK: "GKP",
  DEF: "DEF",
  MID: "MID",
  FWD: "FWD",
};

function Recommendations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posFilter, setPosFilter] = useState(null);
  const [showHow, setShowHow] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = { limit: 30 };
    if (posFilter) params.position = posFilter;
    getRecommendations(params)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [posFilter]);

  return (
    <Box>
      {/* Header */}
      <Box className="fade-in" sx={{ mb: 3, opacity: 0 }}>
        <Typography
          sx={{
            fontSize: "0.7rem",
            fontWeight: 600,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#f59e0b",
            mb: 0.5,
          }}
        >
          AI Recommendations
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
          AI Picks
        </Typography>
        <Typography sx={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Top picks for {data?.gameweek ? `Gameweek ${data.gameweek}` : "the upcoming gameweek"} — powered by machine learning
        </Typography>
      </Box>

      {/* Position Filter */}
      <Box
        className="fade-in stagger-1"
        sx={{
          display: "flex",
          gap: 2,
          mb: 3,
          flexWrap: "wrap",
          alignItems: "center",
          opacity: 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            borderRadius: "8px",
            border: "1px solid rgba(139, 92, 246, 0.1)",
            overflow: "hidden",
          }}
        >
          {[
            { value: null, label: "All" },
            { value: "GK", label: "GK" },
            { value: "DEF", label: "DEF" },
            { value: "MID", label: "MID" },
            { value: "FWD", label: "FWD" },
          ].map((tab) => {
            const isActive = posFilter === tab.value;
            const activeColor = tab.value ? positionColors[tab.value] : "#a78bfa";
            return (
              <Box
                key={tab.label}
                onClick={() => setPosFilter(tab.value)}
                sx={{
                  px: 2,
                  py: 0.8,
                  cursor: "pointer",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  fontFamily: '"JetBrains Mono", monospace',
                  color: isActive ? "#070b18" : "var(--text-muted)",
                  backgroundColor: isActive ? activeColor : "transparent",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    backgroundColor: isActive ? undefined : "rgba(139, 92, 246, 0.06)",
                  },
                }}
              >
                {tab.label}
              </Box>
            );
          })}
        </Box>

        {data?.total != null && (
          <Typography
            sx={{
              fontSize: "0.75rem",
              color: "var(--text-muted)",
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {data.total} recommendations
          </Typography>
        )}
      </Box>

      {/* Loading */}
      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
        </Box>
      )}

      {/* Table */}
      {!loading && data?.recommendations?.length > 0 && (
        <Box
          className="fade-in stagger-2"
          sx={{
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            overflow: "hidden",
            opacity: 0,
          }}
        >
          {/* Table header */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "40px 2fr 1.2fr 0.6fr 0.6fr 0.8fr 40px",
              px: 3,
              py: 1.5,
              borderBottom: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            {["#", "Player", "Team", "Pos", "Price", "Score", ""].map((h) => (
              <Typography
                key={h}
                sx={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: h === "Score" ? "#f59e0b" : "var(--text-muted)",
                }}
              >
                {h}
              </Typography>
            ))}
          </Box>

          {/* Rows */}
          {data.recommendations.map((rec, i) => {
            const posColor = positionColors[rec.position] || "var(--text-muted)";
            const summary = rec.explanation?.summary || "";

            return (
              <Link to={`/players/${rec.player_id}`} key={rec.player_id}>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "40px 2fr 1.2fr 0.6fr 0.6fr 0.8fr 40px",
                    px: 3,
                    py: 1.5,
                    alignItems: "center",
                    borderBottom: "1px solid var(--border-subtle)",
                    transition: "all 0.15s ease",
                    cursor: "pointer",
                    "&:hover": {
                      backgroundColor: "var(--bg-card-hover)",
                    },
                    "&:last-child": {
                      borderBottom: "none",
                    },
                  }}
                >
                  {/* Rank */}
                  <Typography
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.8rem",
                      fontFamily: '"JetBrains Mono", monospace',
                      color: i < 3 ? "#f59e0b" : "var(--text-muted)",
                    }}
                  >
                    {i + 1}
                  </Typography>

                  {/* Player name + clean reason */}
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: "0.875rem" }}>
                      {rec.player_name}
                    </Typography>
                    {summary && (
                      <Typography
                        sx={{
                          fontSize: "0.7rem",
                          color: "var(--text-muted)",
                          mt: 0.2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {summary}
                      </Typography>
                    )}
                  </Box>

                  {/* Team */}
                  <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    {rec.team_name}
                  </Typography>

                  {/* Position badge */}
                  <Box>
                    <Box
                      sx={{
                        display: "inline-flex",
                        px: 1,
                        py: 0.3,
                        borderRadius: "4px",
                        backgroundColor: posColor + "15",
                        border: `1px solid ${posColor}30`,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.65rem",
                          fontWeight: 700,
                          color: posColor,
                          fontFamily: '"JetBrains Mono", monospace',
                        }}
                      >
                        {positionLabels[rec.position] || rec.position}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Price */}
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "#e8eaff",
                    }}
                  >
                    {rec.price.toFixed(1)}m
                  </Typography>

                  {/* Score */}
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "#f59e0b",
                    }}
                  >
                    {rec.recommendation_score.toFixed(1)}
                  </Typography>

                  {/* Arrow */}
                  <ArrowForwardIcon
                    sx={{ fontSize: 14, color: "var(--text-muted)" }}
                  />
                </Box>
              </Link>
            );
          })}
        </Box>
      )}

      {/* Empty state */}
      {!loading && (!data?.recommendations || data.recommendations.length === 0) && (
        <Box
          sx={{
            p: 5,
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            textAlign: "center",
          }}
        >
          <AutoAwesomeIcon sx={{ fontSize: 48, color: "var(--text-muted)", mb: 2 }} />
          <Typography sx={{ fontWeight: 700, fontSize: "1.1rem", mb: 1, fontFamily: '"Sora", sans-serif' }}>
            No Recommendations Yet
          </Typography>
          <Typography sx={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Recommendations will appear here once the AI model has been trained on player data.
          </Typography>
        </Box>
      )}

      {/* How it works */}
      <Box className="fade-in stagger-3" sx={{ mt: 3, opacity: 0 }}>
        <Box
          onClick={() => setShowHow(!showHow)}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            cursor: "pointer",
            color: "var(--text-muted)",
            "&:hover": { color: "var(--text-secondary)" },
            transition: "color 0.2s",
          }}
        >
          <ExpandMoreIcon
            sx={{
              fontSize: 16,
              transform: showHow ? "rotate(180deg)" : "none",
              transition: "transform 0.2s",
            }}
          />
          <Typography sx={{ fontSize: "0.75rem", fontWeight: 600 }}>
            How does this work?
          </Typography>
        </Box>

        {showHow && (
          <Box
            sx={{
              mt: 1.5,
              p: 2.5,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
            }}
          >
            <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
              Our AI combines two approaches to predict player performance:{" "}
              <strong style={{ color: "#e8eaff" }}>rule-based analysis</strong> (looking at
              recent form, season average, fixture difficulty, and value for money) and a{" "}
              <strong style={{ color: "#e8eaff" }}>machine learning model</strong> trained on
              historical performance data. The final score blends both (40% rules + 60% ML) to
              estimate how each player will perform in the next gameweek.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default Recommendations;
