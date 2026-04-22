import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Box, Typography, CircularProgress, Collapse } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { getPlayer, getPlayerScores, getPlayerForm, getPlayerUpcoming } from "../api/client";

const positionConfig = {
  GK: { color: "var(--pos-gk)", hex: "#f59e0b", label: "Goalkeeper" },
  DEF: { color: "var(--pos-def)", hex: "#3b82f6", label: "Defender" },
  MID: { color: "var(--pos-mid)", hex: "#8b5cf6", label: "Midfielder" },
  FWD: { color: "var(--pos-fwd)", hex: "#ef4444", label: "Forward" },
};

const statusConfig = {
  a: { label: "Available", color: "#10b981" },
  d: { label: "Doubtful", color: "#f59e0b" },
  i: { label: "Injured", color: "#ef4444" },
  s: { label: "Suspended", color: "#ef4444" },
  u: { label: "Unavailable", color: "var(--text-muted)" },
  n: { label: "Not in Squad", color: "var(--text-muted)" },
};

function InfoRow({ label, value, mono }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        py: 1.2,
        borderBottom: "1px solid var(--border-subtle)",
        "&:last-child": { borderBottom: "none" },
      }}
    >
      <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: "0.85rem",
          fontWeight: 600,
          color: "#e8eaff",
          fontFamily: mono ? '"JetBrains Mono", monospace' : "inherit",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

function ScoreBadge({ label, value, color }) {
  return (
    <Box sx={{ textAlign: "center" }}>
      <Typography
        sx={{
          fontSize: "1.6rem",
          fontWeight: 800,
          fontFamily: '"JetBrains Mono", monospace',
          color,
        }}
      >
        {value}
      </Typography>
      <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500 }}>
        {label}
      </Typography>
    </Box>
  );
}

function PlayerDetail() {
  const { id } = useParams();
  const [player, setPlayer] = useState(null);
  const [scores, setScores] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedGw, setExpandedGw] = useState(null);
  const [form, setForm] = useState(null);
  const [upcoming, setUpcoming] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getPlayer(id),
      getPlayerScores(id).catch(() => null),
      getPlayerForm(id).catch(() => null),
      getPlayerUpcoming(id).catch(() => null),
    ])
      .then(([playerData, scoreData, formData, upcomingData]) => {
        setPlayer(playerData);
        setScores(scoreData);
        setForm(formData);
        setUpcoming(upcomingData);
      })
      .catch(() => setError("Could not load player details."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 12 }}>
        <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
      </Box>
    );
  }

  if (error || !player) {
    return (
      <Box sx={{ textAlign: "center", py: 12 }}>
        <Typography sx={{ color: "#ef4444", fontSize: "0.9rem" }}>
          {error || "Player not found"}
        </Typography>
      </Box>
    );
  }

  const pos = positionConfig[player.position] || positionConfig.MID;

  // Radar data — NO discipline
  const radarData = scores
    ? [
        { category: "Goals", value: scores.average.goal_contribution_score, fullMark: 10 },
        { category: "Passing", value: scores.average.passing_score, fullMark: 10 },
        { category: "Defending", value: scores.average.defending_score, fullMark: 10 },
        { category: "Possession", value: scores.average.possession_score, fullMark: 10 },
        { category: "Pressing", value: scores.average.pressing_score, fullMark: 10 },
        ...(player.position === "GK"
          ? [{ category: "Goalkeeping", value: scores.average.goalkeeping_score, fullMark: 10 }]
          : []),
      ]
    : [];

  // Line chart data
  const historyData = scores
    ? scores.history.map((h) => ({
        gw: `GW${h.gameweek_number}`,
        "Total Points": h.total_points,
        "FPL Points": h.fpl_points,
      }))
    : [];

  return (
    <Box>
      {/* Back link */}
      <Link to="/players">
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            mb: 3,
            color: "var(--text-muted)",
            fontSize: "0.8rem",
            fontWeight: 500,
            transition: "color 0.2s",
            "&:hover": { color: "#e8eaff" },
          }}
        >
          <ArrowBackIcon sx={{ fontSize: 16 }} />
          Back to Players
        </Box>
      </Link>

      {/* Player Header Card */}
      <Box
        className="fade-in"
        sx={{
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-subtle)",
          backgroundColor: "var(--bg-card)",
          overflow: "hidden",
          mb: 3,
          opacity: 0,
        }}
      >
        {/* Accent bar */}
        <Box
          sx={{
            height: 3,
            background: `linear-gradient(90deg, ${pos.hex}, transparent)`,
          }}
        />

        <Box
          sx={{
            p: { xs: 3, md: 4 },
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            gap: 4,
            alignItems: { md: "center" },
          }}
        >
          {/* Player photo */}
          <Box
            sx={{
              width: 90,
              height: 112,
              borderRadius: "12px",
              background: `${pos.hex}12`,
              border: `2px solid ${pos.hex}30`,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            {player.photo_url ? (
              <Box
                component="img"
                src={player.photo_url}
                alt={player.name}
                sx={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "top center",
                }}
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.parentElement.innerHTML = `<span style="font-size:1.8rem;font-weight:800;color:${pos.hex};padding-bottom:8px">${player.name.charAt(0)}</span>`;
                }}
              />
            ) : (
              <Typography
                sx={{ fontSize: "1.8rem", fontWeight: 800, color: pos.hex, pb: 1 }}
              >
                {player.name.charAt(0)}
              </Typography>
            )}
          </Box>

          <Box sx={{ flexGrow: 1 }}>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                fontSize: { xs: "1.6rem", md: "2rem" },
                lineHeight: 1.1,
                mb: 1,
              }}
            >
              {player.name}
            </Typography>

            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
              <Box
                sx={{
                  px: 1.5,
                  py: 0.4,
                  borderRadius: "6px",
                  backgroundColor: pos.hex + "15",
                  border: `1px solid ${pos.hex}30`,
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: pos.hex,
                    fontFamily: '"JetBrains Mono", monospace',
                  }}
                >
                  {pos.label.toUpperCase()}
                </Typography>
              </Box>

              <Typography sx={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                {player.team.name}
              </Typography>

              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <FiberManualRecordIcon
                  sx={{
                    fontSize: 8,
                    color: (statusConfig[player.status] || statusConfig.a).color,
                  }}
                />
                <Typography
                  sx={{
                    fontSize: "0.75rem",
                    color: (statusConfig[player.status] || statusConfig.a).color,
                    fontWeight: 500,
                  }}
                >
                  {(statusConfig[player.status] || statusConfig.a).label}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Price + Points */}
          <Box
            sx={{
              display: "flex",
              gap: 4,
              alignItems: "center",
              textAlign: { xs: "left", md: "right" },
            }}
          >
            {scores && (
              <ScoreBadge label="Total Pts" value={scores.total_points} color="#f59e0b" />
            )}
            {scores && (
              <ScoreBadge label="Avg/GW" value={scores.avg_points_per_gw} color="var(--text-secondary)" />
            )}
            <Box>
              <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500, mb: 0.3 }}>
                Market Value
              </Typography>
              <Typography
                sx={{
                  fontSize: "1.8rem",
                  fontWeight: 800,
                  fontFamily: '"JetBrains Mono", monospace',
                  background: "linear-gradient(135deg, #a78bfa, #6366f1)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {player.price.toFixed(1)}m
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Form + Upcoming row */}
      {(form || upcoming) && (
        <Box
          className="fade-in stagger-1"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            gap: 3,
            mb: 3,
            opacity: 0,
          }}
        >
          {/* Recent Form */}
          {form && form.form && form.form.length > 0 && (
            <Box
              sx={{
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
                overflow: "hidden",
              }}
            >
              <Box sx={{ px: 3, py: 2, borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
                    Recent Form
                  </Typography>
                  <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Last {form.form.length} gameweeks
                  </Typography>
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  <Typography sx={{ fontSize: "1.4rem", fontWeight: 800, fontFamily: '"JetBrains Mono", monospace', color: form.avg_form >= 5 ? "#10b981" : form.avg_form >= 3 ? "#f59e0b" : "#ef4444" }}>
                    {form.avg_form}
                  </Typography>
                  <Typography sx={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>avg pts</Typography>
                </Box>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "center", gap: 1.5, p: 3 }}>
                {form.form.map((f) => (
                  <Box key={f.gameweek} sx={{ textAlign: "center" }}>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: "10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: f.total_points >= 7 ? "rgba(16,185,129,0.15)" : f.total_points >= 4 ? "rgba(245,158,11,0.12)" : f.total_points >= 1 ? "rgba(139,92,246,0.08)" : "rgba(239,68,68,0.1)",
                        border: `1px solid ${f.total_points >= 7 ? "rgba(16,185,129,0.3)" : f.total_points >= 4 ? "rgba(245,158,11,0.25)" : f.total_points >= 1 ? "rgba(139,92,246,0.15)" : "rgba(239,68,68,0.2)"}`,
                      }}
                    >
                      <Typography sx={{ fontSize: "0.95rem", fontWeight: 800, fontFamily: '"JetBrains Mono", monospace', color: f.total_points >= 7 ? "#10b981" : f.total_points >= 4 ? "#f59e0b" : f.total_points >= 1 ? "#a78bfa" : "#ef4444" }}>
                        {f.total_points}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontSize: "0.6rem", color: "var(--text-muted)", mt: 0.5, fontFamily: '"JetBrains Mono", monospace' }}>
                      GW{f.gameweek}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {/* Upcoming Fixtures */}
          {upcoming && upcoming.fixtures && upcoming.fixtures.length > 0 && (
            <Box
              sx={{
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-card)",
                overflow: "hidden",
              }}
            >
              <Box sx={{ px: 3, py: 2, borderBottom: "1px solid var(--border-subtle)" }}>
                <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
                  Upcoming Fixtures
                </Typography>
                <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  Next {upcoming.fixtures.length} matches
                </Typography>
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column" }}>
                {upcoming.fixtures.map((fix) => (
                  <Box
                    key={fix.gameweek}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      px: 3,
                      py: 1.5,
                      borderBottom: "1px solid var(--border-subtle)",
                      "&:last-child": { borderBottom: "none" },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Typography
                        sx={{
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          fontFamily: '"JetBrains Mono", monospace',
                          color: "var(--text-muted)",
                          width: 36,
                        }}
                      >
                        GW{fix.gameweek}
                      </Typography>
                      <Typography sx={{ fontSize: "0.85rem", fontWeight: 600 }}>
                        {fix.opponent.name}
                      </Typography>
                      <Box
                        sx={{
                          px: 0.8,
                          py: 0.2,
                          borderRadius: "4px",
                          fontSize: "0.6rem",
                          fontWeight: 700,
                          fontFamily: '"JetBrains Mono", monospace',
                          color: fix.is_home ? "#10b981" : "#a78bfa",
                          backgroundColor: fix.is_home ? "rgba(16,185,129,0.1)" : "rgba(139,92,246,0.08)",
                          border: `1px solid ${fix.is_home ? "rgba(16,185,129,0.2)" : "rgba(139,92,246,0.15)"}`,
                        }}
                      >
                        {fix.is_home ? "H" : "A"}
                      </Box>
                    </Box>
                    {fix.kickoff_time && (
                      <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontFamily: '"JetBrains Mono", monospace' }}>
                        {new Date(fix.kickoff_time).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Box>
      )}

      {/* Gameweek Points History Table */}
      {scores && scores.history.length > 0 && (
        <Box
          className="fade-in stagger-1"
          sx={{
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            overflow: "hidden",
            mb: 3,
            opacity: 0,
          }}
        >
          <Box sx={{ px: 3, py: 2, borderBottom: "1px solid var(--border-subtle)" }}>
            <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
              Gameweek History
            </Typography>
            <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Click a row to see the extra points breakdown
            </Typography>
          </Box>

          {/* Table header */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "0.6fr 1fr 1fr 1fr 30px",
              px: 3,
              py: 1.2,
              borderBottom: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            {["GW", "FPL Pts", "Extra Pts", "Total", ""].map((h) => (
              <Typography
                key={h}
                sx={{
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: h === "Total" ? "#f59e0b" : "var(--text-muted)",
                  textAlign: h === "GW" || h === "" ? "left" : "right",
                }}
              >
                {h}
              </Typography>
            ))}
          </Box>

          {/* Table rows */}
          <Box sx={{ maxHeight: 450, overflow: "auto" }}>
            {[...scores.history].reverse().map((h) => {
              const hasBreakdown = h.extra_breakdown && h.extra_breakdown.length > 0;
              const isExpanded = expandedGw === h.gameweek_number;
              return (
                <Box key={h.gameweek_number}>
                  <Box
                    onClick={() => hasBreakdown && setExpandedGw(isExpanded ? null : h.gameweek_number)}
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "0.6fr 1fr 1fr 1fr 30px",
                      px: 3,
                      py: 1.2,
                      borderBottom: "1px solid var(--border-subtle)",
                      cursor: hasBreakdown ? "pointer" : "default",
                      transition: "background-color 0.15s",
                      "&:hover": hasBreakdown ? { backgroundColor: "var(--bg-card-hover)" } : {},
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        fontFamily: '"JetBrains Mono", monospace',
                        color: "var(--text-secondary)",
                      }}
                    >
                      {h.gameweek_number}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        fontFamily: '"JetBrains Mono", monospace',
                        color: "#e8eaff",
                        textAlign: "right",
                      }}
                    >
                      {h.fpl_points}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        fontFamily: '"JetBrains Mono", monospace',
                        color: h.extra_points > 0 ? "#10b981" : h.extra_points < 0 ? "#ef4444" : "var(--text-muted)",
                        textAlign: "right",
                      }}
                    >
                      {h.extra_points > 0 ? `+${h.extra_points}` : h.extra_points}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        fontFamily: '"JetBrains Mono", monospace',
                        color: "#f59e0b",
                        textAlign: "right",
                      }}
                    >
                      {h.total_points}
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {hasBreakdown && (
                        <ExpandMoreIcon
                          sx={{
                            fontSize: 16,
                            color: "var(--text-muted)",
                            transform: isExpanded ? "rotate(180deg)" : "none",
                            transition: "transform 0.2s",
                          }}
                        />
                      )}
                    </Box>
                  </Box>
                  {/* Extra breakdown dropdown */}
                  <Collapse in={isExpanded}>
                    <Box
                      sx={{
                        px: 3,
                        py: 1.5,
                        backgroundColor: "rgba(139, 92, 246, 0.04)",
                        borderBottom: "1px solid var(--border-subtle)",
                      }}
                    >
                      <Typography sx={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--text-secondary)", mb: 0.8, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                        Extra Points Breakdown
                      </Typography>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.8 }}>
                        {(h.extra_breakdown || []).map((reason, idx) => {
                          const isNegative = reason.toLowerCase().includes("yellow") || reason.toLowerCase().includes("red");
                          return (
                            <Box
                              key={idx}
                              sx={{
                                px: 1.2,
                                py: 0.4,
                                borderRadius: "6px",
                                fontSize: "0.72rem",
                                fontWeight: 600,
                                backgroundColor: isNegative ? "rgba(239, 68, 68, 0.08)" : "rgba(16, 185, 129, 0.08)",
                                border: `1px solid ${isNegative ? "rgba(239, 68, 68, 0.2)" : "rgba(16, 185, 129, 0.2)"}`,
                                color: isNegative ? "#ef4444" : "#10b981",
                              }}
                            >
                              {reason}
                            </Box>
                          );
                        })}
                      </Box>
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {/* Content Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 3,
          mb: 3,
        }}
      >
        {/* Radar Chart */}
        <Box
          className="fade-in stagger-2"
          sx={{
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            p: 3,
            opacity: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 0.5, fontFamily: '"Sora", sans-serif' }}>
            Performance Profile
          </Typography>
          <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)", mb: 2 }}>
            Average across categories: Goals, Passing, Defending, Possession, Pressing{player.position === "GK" ? ", Goalkeeping" : ""}
            {scores && ` · ${scores.games_played} games`}
          </Typography>

          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid
                  stroke="rgba(139, 92, 246, 0.1)"
                  strokeDasharray="3 3"
                />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{
                    fill: "#7c7fa8",
                    fontSize: 11,
                    fontFamily: "Outfit",
                    fontWeight: 500,
                  }}
                />
                <PolarRadiusAxis
                  domain={[0, 10]}
                  tick={{ fill: "#454870", fontSize: 9 }}
                  axisLine={false}
                />
                <Radar
                  name="Score"
                  dataKey="value"
                  stroke={pos.hex}
                  fill={pos.hex}
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#161d38",
                    border: "1px solid rgba(139,92,246,0.15)",
                    borderRadius: 8,
                    fontSize: 12,
                    fontFamily: "Outfit",
                  }}
                  formatter={(val) => [val.toFixed(2), "Score"]}
                />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <Box sx={{ py: 8, textAlign: "center" }}>
              <Typography sx={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                No score data available yet
              </Typography>
            </Box>
          )}

          <Typography
            sx={{
              fontSize: "0.7rem",
              color: "var(--text-muted)",
              textAlign: "center",
              mt: 1,
              fontStyle: "italic",
            }}
          >
            Position-weighted scoring system (0-10 scale)
          </Typography>
        </Box>

        {/* Player Info */}
        <Box
          className="fade-in stagger-3"
          sx={{
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            p: 3,
            opacity: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 2, fontFamily: '"Sora", sans-serif' }}>
            Player Info
          </Typography>

          <InfoRow label="Full Name" value={player.name} />
          <InfoRow label="Team" value={player.team.name} />
          <InfoRow label="Position" value={pos.label} />
          {player.detailed_position && (
            <InfoRow label="Role" value={player.detailed_position} />
          )}
          <InfoRow label="Price" value={`${player.price.toFixed(1)}m`} mono />
          <InfoRow
            label="Status"
            value={(statusConfig[player.status] || statusConfig.a).label}
          />
          {player.news && (
            <Box sx={{ py: 1.2, borderBottom: "1px solid var(--border-subtle)" }}>
              <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500, mb: 0.3 }}>
                Details
              </Typography>
              <Typography sx={{ fontSize: "0.8rem", color: (statusConfig[player.status] || statusConfig.a).color, lineHeight: 1.5 }}>
                {player.news}
              </Typography>
            </Box>
          )}
          {player.chance_of_playing != null && player.status !== "a" && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 1.2,
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 500 }}>
                Playing Chance
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box sx={{ width: 60, height: 4, borderRadius: 2, backgroundColor: "rgba(139,92,246,0.1)", overflow: "hidden" }}>
                  <Box sx={{ height: "100%", width: `${player.chance_of_playing}%`, borderRadius: 2, backgroundColor: player.chance_of_playing >= 75 ? "#10b981" : player.chance_of_playing >= 50 ? "#f59e0b" : "#ef4444" }} />
                </Box>
                <Typography sx={{ fontSize: "0.85rem", fontWeight: 600, color: "#e8eaff", fontFamily: '"JetBrains Mono", monospace' }}>
                  {player.chance_of_playing}%
                </Typography>
              </Box>
            </Box>
          )}
          {scores && (
            <>
              <InfoRow label="Games Played" value={scores.games_played} mono />
              <InfoRow label="Total Points" value={scores.total_points} mono />
              <InfoRow label="Avg Points / GW" value={scores.avg_points_per_gw} mono />
            </>
          )}
        </Box>
      </Box>

      {/* Score History Line Chart */}
      {historyData.length > 0 && (
        <Box
          className="fade-in stagger-4"
          sx={{
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
            p: 3,
            opacity: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 0.5, fontFamily: '"Sora", sans-serif' }}>
            Points Trend
          </Typography>
          <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)", mb: 3 }}>
            Total points vs base FPL points per gameweek
          </Typography>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={historyData}>
              <CartesianGrid stroke="rgba(139,92,246,0.06)" strokeDasharray="3 3" />
              <XAxis
                dataKey="gw"
                tick={{ fill: "#454870", fontSize: 10, fontFamily: "JetBrains Mono" }}
                axisLine={{ stroke: "rgba(139,92,246,0.1)" }}
                tickLine={false}
                interval={Math.max(0, Math.floor(historyData.length / 10) - 1)}
              />
              <YAxis
                tick={{ fill: "#454870", fontSize: 10, fontFamily: "JetBrains Mono" }}
                axisLine={false}
                tickLine={false}
                domain={[0, "auto"]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#161d38",
                  border: "1px solid rgba(139,92,246,0.15)",
                  borderRadius: 8,
                  fontSize: 12,
                  fontFamily: "Outfit",
                }}
                formatter={(val) => val.toFixed(2)}
              />
              <Legend
                wrapperStyle={{
                  fontSize: 11,
                  fontFamily: "Outfit",
                  color: "var(--text-secondary)",
                }}
              />
              <Line
                type="monotone"
                dataKey="Total Points"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3, fill: "#f59e0b" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="FPL Points"
                stroke="#454870"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={{ r: 2, fill: "#454870" }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>

          <Box sx={{ mt: 2, display: "flex", gap: 3, justifyContent: "center" }}>
            <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontStyle: "italic" }}>
              Solid line = total points (FPL + extra) | Dashed line = base FPL points
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}

export default PlayerDetail;
