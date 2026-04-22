import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Box, Typography, CircularProgress } from "@mui/material";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PeopleIcon from "@mui/icons-material/People";
import SportsSoccerIcon from "@mui/icons-material/SportsSoccer";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ScheduleIcon from "@mui/icons-material/Schedule";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import { getLeaderboard, getCurrentGameweek, getTeamGameweekPoints, getAiTeamOfTheWeek } from "../api/client";
import PitchView from "../components/PitchView";

const positionStyle = {
  GK: { bg: "var(--pos-gk)", label: "GK" },
  DEF: { bg: "var(--pos-def)", label: "DEF" },
  MID: { bg: "var(--pos-mid)", label: "MID" },
  FWD: { bg: "var(--pos-fwd)", label: "FWD" },
};

function StatCard({ icon: Icon, label, value, delay }) {
  return (
    <Box
      className={`fade-in stagger-${delay}`}
      sx={{
        p: 2.5,
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-card)",
        opacity: 0,
        display: "flex",
        alignItems: "center",
        gap: 2,
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: "10px",
          background: "rgba(139, 92, 246, 0.08)",
          border: "1px solid rgba(139, 92, 246, 0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon sx={{ color: "#a78bfa", fontSize: 22 }} />
      </Box>
      <Box>
        <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, lineHeight: 1, fontFamily: '"Sora", sans-serif' }}>
          {value}
        </Typography>
        <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500 }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

function StepCard({ step, title, desc, to, accentColor, delay }) {
  return (
    <Link to={to}>
      <Box
        className={`fade-in stagger-${delay}`}
        sx={{
          p: 3,
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          backgroundColor: "var(--bg-card)",
          opacity: 0,
          cursor: "pointer",
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          display: "flex",
          alignItems: "center",
          gap: 2.5,
          "&:hover": {
            borderColor: accentColor + "40",
            transform: "translateY(-2px)",
            boxShadow: `0 8px 30px ${accentColor}15`,
          },
        }}
      >
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: "12px",
            background: `linear-gradient(135deg, ${accentColor}20, ${accentColor}08)`,
            border: `1px solid ${accentColor}25`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Typography sx={{
            fontSize: "1.2rem",
            fontWeight: 800,
            fontFamily: '"Sora", sans-serif',
            color: accentColor,
          }}>
            {step}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: "0.95rem", mb: 0.3, fontFamily: '"Sora", sans-serif' }}>
            {title}
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            {desc}
          </Typography>
        </Box>
        <ArrowForwardIcon sx={{ color: "var(--text-muted)", fontSize: 18 }} />
      </Box>
    </Link>
  );
}

function PlayerRow({ entry, rank }) {
  const pos = positionStyle[entry.position] || positionStyle.MID;

  return (
    <Link to={`/players/${entry.player_id}`}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          py: 1.5,
          px: 2,
          borderRadius: "var(--radius-sm)",
          transition: "all 0.2s ease",
          "&:hover": {
            backgroundColor: "var(--bg-card-hover)",
          },
        }}
      >
        <Typography
          sx={{
            width: 28,
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: "0.8rem",
            fontWeight: 700,
            color: rank <= 3 ? "#f59e0b" : "var(--text-muted)",
          }}
        >
          {String(rank).padStart(2, "0")}
        </Typography>

        <Box
          sx={{
            width: 36,
            height: 22,
            borderRadius: "4px",
            backgroundColor: pos.bg + "18",
            border: `1px solid ${pos.bg}35`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography
            sx={{
              fontSize: "0.65rem",
              fontWeight: 700,
              color: pos.bg,
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {pos.label}
          </Typography>
        </Box>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontWeight: 600,
              fontSize: "0.875rem",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {entry.player_name}
          </Typography>
          <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
            {entry.team_name}
          </Typography>
        </Box>

        <Box sx={{ textAlign: "right" }}>
          <Typography
            sx={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: "0.9rem",
              fontWeight: 700,
              color: "#f59e0b",
            }}
          >
            {entry.total_points}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.65rem",
              color: "var(--text-muted)",
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {entry.avg_points} avg
          </Typography>
        </Box>
      </Box>
    </Link>
  );
}

function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    if (!targetDate) return;
    const calc = () => {
      const diff = new Date(targetDate) - new Date();
      if (diff <= 0) { setTimeLeft("Passed"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`);
    };
    calc();
    const interval = setInterval(calc, 60000);
    return () => clearInterval(interval);
  }, [targetDate]);
  return timeLeft;
}

function Dashboard() {
  const [topPlayers, setTopPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gwData, setGwData] = useState(null);
  const [teamPoints, setTeamPoints] = useState(null);
  const [aiTotw, setAiTotw] = useState(null);

  useEffect(() => {
    Promise.all([
      getLeaderboard({ limit: 15 }),
      getCurrentGameweek().catch(() => null),
      getAiTeamOfTheWeek().catch(() => null),
    ]).then(([lb, gw, totw]) => {
      setTopPlayers(lb.entries || []);
      setGwData(gw);
      setAiTotw(totw);
      if (gw?.current) {
        getTeamGameweekPoints(gw.current.number).then(setTeamPoints).catch(() => {});
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const currentGw = gwData?.current;
  const nextGw = gwData?.next;
  const deadline = nextGw?.deadline_time || currentGw?.deadline_time;
  const countdown = useCountdown(deadline);

  return (
    <Box>
      {/* Hero Section */}
      <Box className="fade-in" sx={{ mb: 5, opacity: 0 }}>
        <Typography
          sx={{
            fontSize: { xs: "0.7rem", md: "0.75rem" },
            fontWeight: 600,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#f59e0b",
            mb: 1,
          }}
        >
          Premier League 2024/25
        </Typography>
        <Typography
          variant="h3"
          sx={{
            fontWeight: 800,
            lineHeight: 1.1,
            mb: 1.5,
            fontSize: { xs: "1.8rem", md: "2.4rem" },
          }}
        >
          Fantasy Football,{" "}
          <Box
            component="span"
            sx={{
              background: "linear-gradient(135deg, #a78bfa, #8b5cf6, #6366f1)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Reimagined
          </Box>
        </Typography>
        <Typography
          sx={{
            fontSize: "1rem",
            color: "var(--text-secondary)",
            maxWidth: 560,
            lineHeight: 1.6,
          }}
        >
          Real FPL points plus bonus rewards for the unsung heroes.
          Tackles, recoveries, creativity — every contribution counts.
        </Typography>
      </Box>

      {/* GW Status Panel */}
      {currentGw && (
        <Box
          className="fade-in stagger-1"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr 1fr" },
            gap: 2,
            mb: 4,
            opacity: 0,
          }}
        >
          {/* Current GW Status */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: currentGw.finished ? "rgba(16,185,129,0.08)" : "rgba(245,158,11,0.08)",
                border: `1px solid ${currentGw.finished ? "rgba(16,185,129,0.2)" : "rgba(245,158,11,0.2)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {currentGw.finished ? (
                <CheckCircleIcon sx={{ color: "#10b981", fontSize: 22 }} />
              ) : (
                <SportsSoccerIcon sx={{ color: "#f59e0b", fontSize: 22 }} />
              )}
            </Box>
            <Box>
              <Typography sx={{ fontSize: "1.3rem", fontWeight: 800, lineHeight: 1, fontFamily: '"Sora", sans-serif' }}>
                GW {currentGw.number}
              </Typography>
              <Typography sx={{ fontSize: "0.7rem", color: currentGw.finished ? "#10b981" : "#f59e0b", fontWeight: 600 }}>
                {currentGw.finished ? "Completed" : "In Progress"}
              </Typography>
            </Box>
          </Box>

          {/* Deadline Countdown */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(139,92,246,0.08)",
                border: "1px solid rgba(139,92,246,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ScheduleIcon sx={{ color: "#a78bfa", fontSize: 22 }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: "1.3rem", fontWeight: 800, lineHeight: 1, fontFamily: '"JetBrains Mono", monospace', color: "#a78bfa" }}>
                {countdown || "—"}
              </Typography>
              <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500 }}>
                {nextGw ? `GW ${nextGw.number} Deadline` : "Next Deadline"}
              </Typography>
            </Box>
          </Box>

          {/* Your Team Points */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(245,158,11,0.08)",
                border: "1px solid rgba(245,158,11,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EmojiEventsIcon sx={{ color: "#f59e0b", fontSize: 22 }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: "1.3rem", fontWeight: 800, lineHeight: 1, fontFamily: '"JetBrains Mono", monospace', color: "#f59e0b" }}>
                {teamPoints ? teamPoints.total_points : "—"}
              </Typography>
              <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500 }}>
                Your GW {currentGw.number} Points
              </Typography>
            </Box>
          </Box>

          {/* GW Average */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(99,102,241,0.08)",
                border: "1px solid rgba(99,102,241,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TrendingUpIcon sx={{ color: "#6366f1", fontSize: 22 }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: "1.3rem", fontWeight: 800, lineHeight: 1, fontFamily: '"JetBrains Mono", monospace' }}>
                {currentGw.average_score ?? "—"}
              </Typography>
              <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500 }}>
                GW Average (Highest: {currentGw.highest_score ?? "—"})
              </Typography>
            </Box>
          </Box>
        </Box>
      )}

      {/* AI Team of the Week */}
      {aiTotw && aiTotw.team && aiTotw.team.length > 0 && (
        <Box className="fade-in stagger-2" sx={{ mb: 4, opacity: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
            <AutoAwesomeIcon sx={{ color: "#a78bfa", fontSize: 20 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: "1.1rem", fontFamily: '"Sora", sans-serif' }}>
                AI Team of the Week
              </Typography>
              <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Predicted best XI for GW {aiTotw.gameweek} by our machine learning model
              </Typography>
            </Box>
            <Box
              sx={{
                ml: "auto",
                px: 1.2,
                py: 0.4,
                borderRadius: "6px",
                backgroundColor: "rgba(139,92,246,0.1)",
                border: "1px solid rgba(139,92,246,0.2)",
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.6rem",
                  fontWeight: 700,
                  color: "#a78bfa",
                  fontFamily: '"JetBrains Mono", monospace',
                  letterSpacing: "0.05em",
                }}
              >
                AI PREDICTED
              </Typography>
            </Box>
          </Box>
          <PitchView
            players={aiTotw.team}
            pointsKey="predicted_score"
          />
        </Box>
      )}

      {/* Main Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 3,
        }}
      >
        {/* Leaderboard */}
        <Box
          className="fade-in stagger-3"
          sx={{
            p: 0,
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            overflow: "hidden",
            opacity: 0,
          }}
        >
          <Box
            sx={{
              px: 3,
              py: 2,
              borderBottom: "1px solid var(--border-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
                Top Performers
              </Typography>
              <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                By total season points (FPL + Extra)
              </Typography>
            </Box>
            <Link to="/players">
              <Typography
                sx={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "#a78bfa",
                  "&:hover": { color: "#c4b5fd" },
                }}
              >
                View all
              </Typography>
            </Link>
          </Box>

          <Box sx={{ p: 1 }}>
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
                <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
              </Box>
            ) : (
              topPlayers.map((entry, i) => (
                <PlayerRow key={entry.player_id} entry={entry} rank={i + 1} />
              ))
            )}
          </Box>
        </Box>

        {/* Right column */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {/* Getting Started */}
          <Box
            className="fade-in stagger-4"
            sx={{
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-card)",
              overflow: "hidden",
              opacity: 0,
            }}
          >
            <Box
              sx={{
                px: 3,
                py: 2,
                borderBottom: "1px solid var(--border-subtle)",
                background: "linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(99,102,241,0.03) 100%)",
              }}
            >
              <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
                How to Get Started
              </Typography>
              <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Follow these steps to build your dream team
              </Typography>
            </Box>
            <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
              <StepCard
                step="1"
                title="Browse Players"
                desc="Explore 825 Premier League players with stats and scores"
                to="/players"
                accentColor="#3b82f6"
                delay={5}
              />
              <StepCard
                step="2"
                title="Build Your Squad"
                desc="Pick up to 15 players within your 100m budget"
                to="/my-team"
                accentColor="#8b5cf6"
                delay={5}
              />
              <StepCard
                step="3"
                title="Check AI Picks"
                desc="Get smart recommendations powered by machine learning"
                to="/recommendations"
                accentColor="#f59e0b"
                delay={6}
              />
              <StepCard
                step="4"
                title="Learn the Rules"
                desc="See how points work — FPL rules plus our bonus system"
                to="/rules"
                accentColor="#10b981"
                delay={6}
              />
            </Box>
          </Box>

          {/* Scoring Quick Summary */}
          <Box
            className="fade-in stagger-5"
            sx={{
              p: 3,
              borderRadius: "var(--radius-lg)",
              border: "1px solid rgba(139, 92, 246, 0.12)",
              backgroundColor: "rgba(139, 92, 246, 0.03)",
              opacity: 0,
            }}
          >
            <Typography
              sx={{
                fontWeight: 700,
                fontSize: "0.95rem",
                mb: 1.5,
                display: "flex",
                alignItems: "center",
                gap: 1,
                fontFamily: '"Sora", sans-serif',
              }}
            >
              <TrendingUpIcon sx={{ fontSize: 18, color: "#a78bfa" }} />
              How Scoring Works
            </Typography>
            <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
              <strong style={{ color: "#e8eaff" }}>Total Points = FPL Points + Our Extra Points</strong>
              <br /><br />
              We start with the <strong style={{ color: "#e8eaff" }}>official FPL points</strong> every
              player earns (goals, assists, clean sheets, etc.), then add{" "}
              <strong style={{ color: "#a78bfa" }}>extra bonus points</strong> that
              reward "glue players" for tackles, recoveries, creativity, and other key actions.
            </Typography>
            <Link to="/rules">
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 2, color: "#a78bfa", "&:hover": { color: "#c4b5fd" } }}>
                <MenuBookIcon sx={{ fontSize: 16 }} />
                <Typography sx={{ fontSize: "0.8rem", fontWeight: 600 }}>
                  See full scoring rules
                </Typography>
              </Box>
            </Link>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default Dashboard;
