import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  InputAdornment,
  Collapse,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SportsSoccerIcon from "@mui/icons-material/SportsSoccer";
import AssistIcon from "@mui/icons-material/Handshake";
import ShieldIcon from "@mui/icons-material/Shield";
import SaveIcon from "@mui/icons-material/SportsCricket";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import { getPlayers, getTopStats } from "../api/client";

const positionConfig = {
  GK: { color: "var(--pos-gk)", hex: "#f59e0b", label: "GKP" },
  DEF: { color: "var(--pos-def)", hex: "#3b82f6", label: "DEF" },
  MID: { color: "var(--pos-mid)", hex: "#8b5cf6", label: "MID" },
  FWD: { color: "var(--pos-fwd)", hex: "#ef4444", label: "FWD" },
};

const positionTabs = [
  { value: "", label: "All" },
  { value: "GK", label: "GK" },
  { value: "DEF", label: "DEF" },
  { value: "MID", label: "MID" },
  { value: "FWD", label: "FWD" },
];

/** Shorten a full name to first + last name if it's too long */
function shortName(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

const STAT_CATEGORIES = [
  { key: "goals", label: "Top Scorers", icon: SportsSoccerIcon, unit: "goals", color: "#ef4444" },
  { key: "assists", label: "Top Assists", icon: AssistIcon, unit: "assists", color: "#a78bfa" },
  { key: "clean_sheet", label: "Clean Sheets", icon: ShieldIcon, unit: "clean sheets", color: "#10b981" },
  { key: "saves", label: "Top Saves", icon: SaveIcon, unit: "saves", color: "#f59e0b" },
  { key: "creativity", label: "Most Creative", icon: AutoAwesomeIcon, unit: "creativity", color: "#8b5cf6" },
  { key: "threat", label: "Biggest Threat", icon: WhatshotIcon, unit: "threat", color: "#ef4444" },
];

function Players() {
  const [players, setPlayers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("");
  const [sortBy, setSortBy] = useState("name");

  // Top stats
  const [topStats, setTopStats] = useState({});
  const [statsLoading, setStatsLoading] = useState(true);
  const [expandedStat, setExpandedStat] = useState(null);

  // Fetch top stats on mount
  useEffect(() => {
    setStatsLoading(true);
    Promise.all(
      STAT_CATEGORIES.map((cat) =>
        getTopStats(cat.key, { limit: 20 }).catch(() => [])
      )
    ).then((results) => {
      const map = {};
      STAT_CATEGORIES.forEach((cat, i) => {
        map[cat.key] = results[i];
      });
      setTopStats(map);
      setStatsLoading(false);
    });
  }, []);

  // Fetch player table
  useEffect(() => {
    setLoading(true);
    const params = { limit: 100, sort_by: sortBy };
    if (search) params.search = search;
    if (position) params.position = position;

    getPlayers(params)
      .then((data) => {
        setPlayers(data.players || []);
        setTotal(data.total || 0);
      })
      .catch(() => setError("Could not load players. Is the API running?"))
      .finally(() => setLoading(false));
  }, [search, position, sortBy]);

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
            color: "#3b82f6",
            mb: 0.5,
          }}
        >
          Player Database
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
          Players
        </Typography>
        <Typography sx={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          {total} Premier League players — browse, search, and find your next pick
        </Typography>
      </Box>

      {/* ── Top Stats Section ── */}
      {!statsLoading && (
        <Box className="fade-in stagger-1" sx={{ mb: 4, opacity: 0 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {STAT_CATEGORIES.map((cat) => {
              const data = topStats[cat.key] || [];
              if (data.length === 0) return null;
              const Icon = cat.icon;
              const isExpanded = expandedStat === cat.key;
              const visibleData = isExpanded ? data : data.slice(0, 10);

              return (
                <Box key={cat.key}>
                  {/* Category Header */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      mb: 1.5,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Icon sx={{ fontSize: 18, color: cat.color }} />
                      <Typography
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.95rem",
                          fontFamily: '"Sora", sans-serif',
                        }}
                      >
                        {cat.label}
                      </Typography>
                    </Box>
                    <Box
                      onClick={() =>
                        setExpandedStat(isExpanded ? null : cat.key)
                      }
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        cursor: "pointer",
                        color: "var(--text-muted)",
                        transition: "color 0.2s",
                        "&:hover": { color: "#a78bfa" },
                      }}
                    >
                      <Typography
                        sx={{ fontSize: "0.75rem", fontWeight: 600 }}
                      >
                        {isExpanded ? "Show Less" : "Show More"}
                      </Typography>
                      <ExpandMoreIcon
                        sx={{
                          fontSize: 16,
                          transform: isExpanded
                            ? "rotate(180deg)"
                            : "none",
                          transition: "transform 0.3s",
                        }}
                      />
                    </Box>
                  </Box>

                  {/* Cards */}
                  <Collapse in={!isExpanded} unmountOnExit={false}>
                    {/* Horizontal scroll for collapsed */}
                    <Box
                      sx={{
                        display: "flex",
                        gap: 1.5,
                        overflowX: "auto",
                        pb: 1.5,
                        pt: 1,
                        px: 0.5,
                        scrollbarWidth: "thin",
                        "&::-webkit-scrollbar": { height: 4 },
                        "&::-webkit-scrollbar-thumb": {
                          backgroundColor: "rgba(139,92,246,0.2)",
                          borderRadius: 4,
                        },
                      }}
                    >
                      {visibleData.map((p, idx) => (
                        <StatPlayerCard
                          key={p.player_id}
                          player={p}
                          rank={idx + 1}
                          unit={cat.unit}
                          color={cat.color}
                        />
                      ))}
                    </Box>
                  </Collapse>

                  <Collapse in={isExpanded}>
                    {/* Grid for expanded */}
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, 1fr)",
                          sm: "repeat(3, 1fr)",
                          md: "repeat(5, 1fr)",
                        },
                        gap: 1.5,
                      }}
                    >
                      {data.map((p, idx) => (
                        <StatPlayerCard
                          key={p.player_id}
                          player={p}
                          rank={idx + 1}
                          unit={cat.unit}
                          color={cat.color}
                        />
                      ))}
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
          </Box>
        </Box>
      )}

      {/* ── Filters ── */}
      <Box
        className="fade-in stagger-2"
        sx={{
          display: "flex",
          gap: 2,
          mb: 3,
          flexWrap: "wrap",
          alignItems: "center",
          opacity: 0,
        }}
      >
        <TextField
          placeholder="Search players..."
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "var(--text-muted)", fontSize: 18 }} />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 240, flexGrow: { xs: 1, md: 0 } }}
        />

        {/* Position tabs */}
        <Box
          sx={{
            display: "flex",
            borderRadius: "8px",
            border: "1px solid rgba(139, 92, 246, 0.1)",
            overflow: "hidden",
          }}
        >
          {positionTabs.map((tab) => {
            const isActive = position === tab.value;
            const activeColor = tab.value
              ? positionConfig[tab.value]?.color
              : "#a78bfa";
            return (
              <Box
                key={tab.value}
                onClick={() => setPosition(tab.value)}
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
                    backgroundColor: isActive
                      ? undefined
                      : "rgba(139, 92, 246, 0.06)",
                  },
                }}
              >
                {tab.label}
              </Box>
            );
          })}
        </Box>

        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel>Sort by</InputLabel>
          <Select
            value={sortBy}
            label="Sort by"
            onChange={(e) => setSortBy(e.target.value)}
          >
            <MenuItem value="name">Name</MenuItem>
            <MenuItem value="score">Points</MenuItem>
            <MenuItem value="price">Price</MenuItem>
            <MenuItem value="position">Position</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Results count */}
      <Typography
        className="fade-in stagger-3"
        sx={{
          fontSize: "0.75rem",
          color: "var(--text-muted)",
          mb: 2,
          fontFamily: '"JetBrains Mono", monospace',
          opacity: 0,
        }}
      >
        Showing {players.length} of {total} players
      </Typography>

      {/* Loading */}
      {loading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
        </Box>
      )}

      {/* ── Player Table ── */}
      {!loading && (
        <Box
          className="fade-in stagger-3"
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
              gridTemplateColumns: "44px 2fr 1.2fr 0.6fr 0.6fr 0.7fr 36px",
              px: 3,
              py: 1.5,
              borderBottom: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            {["", "Player", "Team", "Pos", "Price", "Total Pts", ""].map(
              (h) => (
                <Typography
                  key={h || "photo"}
                  sx={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color:
                      h === "Total Pts" && sortBy === "score"
                        ? "#f59e0b"
                        : "var(--text-muted)",
                  }}
                >
                  {h}
                </Typography>
              )
            )}
          </Box>

          {/* Rows */}
          {players.map((p) => {
            const pos = positionConfig[p.position] || positionConfig.MID;
            return (
              <Link to={`/players/${p.id}`} key={p.id}>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns:
                      "44px 2fr 1.2fr 0.6fr 0.6fr 0.7fr 36px",
                    px: 3,
                    py: 1.2,
                    alignItems: "center",
                    borderBottom: "1px solid var(--border-subtle)",
                    transition: "all 0.15s ease",
                    cursor: "pointer",
                    "&:hover": {
                      backgroundColor: "var(--bg-card-hover)",
                      transform: "translateX(2px)",
                    },
                    "&:last-child": {
                      borderBottom: "none",
                    },
                  }}
                >
                  {/* Photo */}
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      overflow: "hidden",
                      border: `2px solid ${pos.hex || pos.color}30`,
                      backgroundColor: `${pos.hex || "#454870"}12`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {p.photo_url ? (
                      <Box
                        component="img"
                        src={p.photo_url}
                        alt=""
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          objectPosition: "top center",
                        }}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      <Typography
                        sx={{
                          fontSize: "0.6rem",
                          fontWeight: 800,
                          color: pos.hex || "#454870",
                          letterSpacing: "0.02em",
                        }}
                      >
                        {(() => {
                          const parts = p.name.trim().split(/\s+/);
                          return parts.length >= 2
                            ? parts[0][0] + parts[parts.length - 1][0]
                            : parts[0][0];
                        })()}
                      </Typography>
                    )}
                  </Box>

                  {/* Name + status */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.8,
                    }}
                  >
                    <Typography
                      sx={{ fontWeight: 600, fontSize: "0.875rem" }}
                    >
                      {p.name}
                    </Typography>
                    {p.status === "d" && (
                      <Box
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          backgroundColor: "#f59e0b",
                          flexShrink: 0,
                        }}
                        title="Doubtful"
                      />
                    )}
                    {(p.status === "i" || p.status === "s") && (
                      <Box
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          backgroundColor: "#ef4444",
                          flexShrink: 0,
                        }}
                        title={
                          p.status === "i" ? "Injured" : "Suspended"
                        }
                      />
                    )}
                  </Box>

                  {/* Team with badge */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.8,
                    }}
                  >
                    {p.team.logo_url && (
                      <Box
                        component="img"
                        src={p.team.logo_url}
                        alt=""
                        sx={{
                          width: 16,
                          height: 16,
                          objectFit: "contain",
                          flexShrink: 0,
                        }}
                        onError={(e) =>
                          (e.target.style.display = "none")
                        }
                      />
                    )}
                    <Typography
                      sx={{
                        fontSize: "0.8rem",
                        color: "var(--text-secondary)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {p.team.name}
                    </Typography>
                  </Box>

                  {/* Position */}
                  <Box>
                    <Box
                      sx={{
                        display: "inline-flex",
                        px: 1,
                        py: 0.3,
                        borderRadius: "4px",
                        backgroundColor: pos.color + "15",
                        border: `1px solid ${pos.color}30`,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.65rem",
                          fontWeight: 700,
                          color: pos.color,
                          fontFamily: '"JetBrains Mono", monospace',
                        }}
                      >
                        {pos.label}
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
                    {p.price.toFixed(1)}m
                  </Typography>

                  {/* Total Pts */}
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color:
                        p.total_points != null
                          ? sortBy === "score"
                            ? "#f59e0b"
                            : "var(--text-secondary)"
                          : "var(--text-muted)",
                    }}
                  >
                    {p.total_points != null ? p.total_points : "\u2014"}
                  </Typography>

                  <ArrowForwardIcon
                    sx={{ fontSize: 14, color: "var(--text-muted)" }}
                  />
                </Box>
              </Link>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

/* ────── Stat Player Card ────── */

function StatPlayerCard({ player, rank, unit, color }) {
  const p = player;
  const pos = positionConfig[p.position] || positionConfig.MID;
  const displayName = shortName(p.player_name);

  return (
    <Link to={`/players/${p.player_id}`}>
      <Box
        sx={{
          width: 150,
          minWidth: 150,
          maxWidth: 150,
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border-subtle)",
          backgroundColor: "var(--bg-card)",
          overflow: "hidden",
          transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          cursor: "pointer",
          "&:hover": {
            borderColor: `${color}40`,
            transform: "translateY(-4px)",
            boxShadow: `0 8px 24px ${color}15`,
          },
        }}
      >
        {/* Photo area */}
        <Box
          sx={{
            position: "relative",
            height: 120,
            backgroundColor: `${color}08`,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {/* Rank badge — consistent style for all ranks */}
          <Box
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              minWidth: 22,
              height: 22,
              px: 0.5,
              borderRadius: "6px",
              backgroundColor: rank <= 3 ? "#f59e0b" : "rgba(139,92,246,0.15)",
              border: rank <= 3 ? "none" : "1px solid rgba(139,92,246,0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 2,
            }}
          >
            <Typography
              sx={{
                fontSize: "0.65rem",
                fontWeight: 800,
                color: rank <= 3 ? "#070b18" : "#a78bfa",
                fontFamily: '"JetBrains Mono", monospace',
              }}
            >
              {rank}
            </Typography>
          </Box>

          {/* Team badge */}
          {p.team_logo_url && (
            <Box
              component="img"
              src={p.team_logo_url}
              alt=""
              sx={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 22,
                height: 22,
                objectFit: "contain",
                zIndex: 2,
              }}
              onError={(e) => (e.target.style.display = "none")}
            />
          )}

          {/* Player photo */}
          {p.photo_url ? (
            <Box
              component="img"
              src={p.photo_url}
              alt={displayName}
              sx={{
                height: "100%",
                maxWidth: "100%",
                objectFit: "contain",
                objectPosition: "bottom center",
              }}
              onError={(e) => {
                e.target.style.display = "none";
                if (e.target.nextSibling) e.target.nextSibling.style.display = "flex";
              }}
            />
          ) : null}
          {/* Fallback initials — always in DOM, hidden when photo loads */}
          <Box
            sx={{
              display: p.photo_url ? "none" : "flex",
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: `linear-gradient(135deg, ${pos.hex}30, ${pos.hex}10)`,
              border: `2px solid ${pos.hex}40`,
              alignItems: "center",
              justifyContent: "center",
              mb: 1,
            }}
          >
            <Typography
              sx={{ fontSize: "1rem", fontWeight: 800, color: pos.hex, letterSpacing: "0.05em" }}
            >
              {(() => {
                const parts = p.player_name.trim().split(/\s+/);
                return parts.length >= 2
                  ? parts[0][0] + parts[parts.length - 1][0]
                  : parts[0][0];
              })()}
            </Typography>
          </Box>
        </Box>

        {/* Info */}
        <Box sx={{ p: 1.5 }}>
          <Typography
            sx={{
              fontSize: "0.75rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              mb: 0.3,
            }}
          >
            {displayName}
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography
              sx={{
                fontSize: "0.62rem",
                color: "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: 80,
              }}
            >
              {p.team_name}
            </Typography>
            <Typography
              sx={{
                fontSize: "0.9rem",
                fontWeight: 800,
                fontFamily: '"JetBrains Mono", monospace',
                color,
              }}
            >
              {Math.round(p.stat_value)}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Link>
  );
}

export default Players;
