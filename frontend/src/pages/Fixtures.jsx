import { useEffect, useState } from "react";
import { Box, Typography, CircularProgress, IconButton } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SportsSoccerIcon from "@mui/icons-material/SportsSoccer";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ScheduleIcon from "@mui/icons-material/Schedule";
import { getGameweekFixtures, getCurrentGameweek } from "../api/client";

function Fixtures() {
  const [gw, setGw] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize to current GW on mount
  useEffect(() => {
    getCurrentGameweek()
      .then((info) => setGw(info?.current?.number || info?.next?.number || 1))
      .catch(() => setGw(1));
  }, []);

  useEffect(() => {
    if (gw == null) return;
    setLoading(true);
    getGameweekFixtures(gw)
      .catch(() => null)
      .then((fixtureData) => setData(fixtureData))
      .finally(() => setLoading(false));
  }, [gw]);

  const gwInfo = data?.gameweek;
  const fixtures = data?.fixtures || [];

  if (gw == null) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
      </Box>
    );
  }

  // Group fixtures by kickoff date
  const grouped = {};
  for (const f of fixtures) {
    const dateKey = f.kickoff_time
      ? new Date(f.kickoff_time).toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "TBC";
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(f);
  }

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
            color: "#10b981",
            mb: 0.5,
          }}
        >
          Fixtures & Results
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
          Gameweek {gw}
        </Typography>
      </Box>

      {/* GW navigator */}
      <Box
        className="fade-in stagger-1"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 3,
          opacity: 0,
        }}
      >
        <IconButton
          onClick={() => setGw(Math.max(1, gw - 1))}
          disabled={gw <= 1}
          sx={{
            color: "#a78bfa",
            border: "1px solid rgba(139,92,246,0.15)",
            "&:disabled": { color: "var(--text-muted)" },
          }}
          size="small"
        >
          <ArrowBackIcon sx={{ fontSize: 18 }} />
        </IconButton>

        <Box
          sx={{
            display: "flex",
            gap: 0.5,
            overflow: "auto",
            flex: 1,
            py: 0.5,
          }}
        >
          {Array.from({ length: 38 }, (_, i) => i + 1).map((n) => (
            <Box
              key={n}
              onClick={() => setGw(n)}
              sx={{
                minWidth: 36,
                height: 32,
                borderRadius: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.7rem",
                fontWeight: 600,
                fontFamily: '"JetBrains Mono", monospace',
                cursor: "pointer",
                color: n === gw ? "#070b18" : "var(--text-muted)",
                backgroundColor: n === gw ? "#a78bfa" : "transparent",
                border: n === gw ? "none" : "1px solid var(--border-subtle)",
                transition: "all 0.15s",
                "&:hover": n !== gw ? { backgroundColor: "rgba(139,92,246,0.08)" } : {},
              }}
            >
              {n}
            </Box>
          ))}
        </Box>

        <IconButton
          onClick={() => setGw(Math.min(38, gw + 1))}
          disabled={gw >= 38}
          sx={{
            color: "#a78bfa",
            border: "1px solid rgba(139,92,246,0.15)",
            "&:disabled": { color: "var(--text-muted)" },
          }}
          size="small"
        >
          <ArrowForwardIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>

      {/* GW info bar */}
      {gwInfo && (
        <Box
          className="fade-in stagger-1"
          sx={{
            display: "flex",
            gap: 3,
            mb: 3,
            flexWrap: "wrap",
            opacity: 0,
          }}
        >
          {gwInfo.finished && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
              <CheckCircleIcon sx={{ fontSize: 16, color: "#10b981" }} />
              <Typography sx={{ fontSize: "0.8rem", color: "#10b981", fontWeight: 600 }}>
                Completed
              </Typography>
            </Box>
          )}
          {!gwInfo.finished && gwInfo.deadline_time && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
              <ScheduleIcon sx={{ fontSize: 16, color: "#f59e0b" }} />
              <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Deadline: {new Date(gwInfo.deadline_time).toLocaleString("en-GB", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Typography>
            </Box>
          )}
          {gwInfo.average_score != null && (
            <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Avg: <strong style={{ color: "#e8eaff" }}>{gwInfo.average_score}</strong> pts
            </Typography>
          )}
          {gwInfo.highest_score != null && (
            <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>
              Highest: <strong style={{ color: "#f59e0b" }}>{gwInfo.highest_score}</strong> pts
            </Typography>
          )}
        </Box>
      )}

      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
        </Box>
      )}

      {/* Fixtures grouped by date */}
      {!loading && (
        <Box
          className="fade-in stagger-2"
          sx={{ display: "flex", flexDirection: "column", gap: 3, opacity: 0 }}
        >
          {Object.entries(grouped).map(([dateStr, matches]) => (
            <Box key={dateStr}>
              <Typography
                sx={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  mb: 1.5,
                  letterSpacing: "0.05em",
                }}
              >
                {dateStr}
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {matches.map((f) => (
                  <FixtureCard key={f.id} fixture={f} />
                ))}
              </Box>
            </Box>
          ))}

          {fixtures.length === 0 && (
            <Box
              sx={{
                p: 5,
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
                textAlign: "center",
              }}
            >
              <SportsSoccerIcon sx={{ fontSize: 48, color: "var(--text-muted)", mb: 2 }} />
              <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 0.5 }}>
                No fixtures found
              </Typography>
              <Typography sx={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                This gameweek doesn't have any scheduled matches yet.
              </Typography>
            </Box>
          )}
        </Box>
      )}

    </Box>
  );
}

function FixtureCard({ fixture }) {
  const { home_team, away_team, home_score, away_score, played, kickoff_time } = fixture;
  const time = kickoff_time
    ? new Date(kickoff_time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : "TBC";

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-card)",
        overflow: "hidden",
        transition: "border-color 0.2s",
        "&:hover": { borderColor: "rgba(139,92,246,0.15)" },
      }}
    >
      {/* Home team */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 1.5,
          px: 3,
          py: 2,
        }}
      >
        <Typography sx={{ fontSize: "0.9rem", fontWeight: 600, textAlign: "right" }}>
          {home_team.name}
        </Typography>
        {home_team.logo_url ? (
          <Box
            component="img"
            src={home_team.logo_url}
            alt={home_team.short_name}
            sx={{ width: 28, height: 28, objectFit: "contain", flexShrink: 0 }}
            onError={(e) => (e.target.style.display = "none")}
          />
        ) : (
          <Typography
            sx={{
              fontSize: "0.65rem",
              fontWeight: 700,
              fontFamily: '"JetBrains Mono", monospace',
              color: "var(--text-muted)",
              px: 0.8,
              py: 0.2,
              borderRadius: "3px",
              backgroundColor: "rgba(139,92,246,0.06)",
            }}
          >
            {home_team.short_name}
          </Typography>
        )}
      </Box>

      {/* Score / Time */}
      <Box
        sx={{
          width: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
          px: 2,
          py: 2,
          backgroundColor: played ? "rgba(139,92,246,0.06)" : "rgba(245,158,11,0.04)",
          borderLeft: "1px solid var(--border-subtle)",
          borderRight: "1px solid var(--border-subtle)",
        }}
      >
        {played ? (
          <Typography
            sx={{
              fontSize: "1.1rem",
              fontWeight: 800,
              fontFamily: '"JetBrains Mono", monospace',
              color: "#e8eaff",
            }}
          >
            {home_score} - {away_score}
          </Typography>
        ) : (
          <Typography
            sx={{
              fontSize: "0.8rem",
              fontWeight: 600,
              fontFamily: '"JetBrains Mono", monospace',
              color: "#f59e0b",
            }}
          >
            {time}
          </Typography>
        )}
      </Box>

      {/* Away team */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 3,
          py: 2,
        }}
      >
        {away_team.logo_url ? (
          <Box
            component="img"
            src={away_team.logo_url}
            alt={away_team.short_name}
            sx={{ width: 28, height: 28, objectFit: "contain", flexShrink: 0 }}
            onError={(e) => (e.target.style.display = "none")}
          />
        ) : (
          <Typography
            sx={{
              fontSize: "0.65rem",
              fontWeight: 700,
              fontFamily: '"JetBrains Mono", monospace',
              color: "var(--text-muted)",
              px: 0.8,
              py: 0.2,
              borderRadius: "3px",
              backgroundColor: "rgba(139,92,246,0.06)",
            }}
          >
            {away_team.short_name}
          </Typography>
        )}
        <Typography sx={{ fontSize: "0.9rem", fontWeight: 600 }}>
          {away_team.name}
        </Typography>
      </Box>
    </Box>
  );
}

export default Fixtures;
