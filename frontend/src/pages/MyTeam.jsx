import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Box,
  Typography,
  CircularProgress,
  IconButton,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  Snackbar,
  Alert,
  Popover,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import AddIcon from "@mui/icons-material/Add";
import GroupsIcon from "@mui/icons-material/Groups";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
  getTeam,
  addPlayerToTeam,
  removePlayerFromTeam,
  setCaptain,
  getPlayers,
  getCurrentGameweek,
  getTeamGameweekPoints,
} from "../api/client";

const positionColors = {
  GK: "#f59e0b",
  DEF: "#3b82f6",
  MID: "#8b5cf6",
  FWD: "#ef4444",
};

const positionOrder = ["GK", "DEF", "MID", "FWD"];
const maxSlots = { GK: 2, DEF: 5, MID: 5, FWD: 3 };

function MyTeam() {
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });

  // Add player modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPosition, setModalPosition] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [positionFilter, setPositionFilter] = useState(null);

  const [gwPoints, setGwPoints] = useState(null);
  const [currentGwNum, setCurrentGwNum] = useState(null);

  const fetchTeam = useCallback(() => {
    getTeam()
      .then(setTeam)
      .catch(() => setError("Could not load team."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchTeam();
    getCurrentGameweek().then((data) => {
      const gw = data?.current;
      if (gw) {
        setCurrentGwNum(gw.number);
        getTeamGameweekPoints(gw.number).then(setGwPoints).catch(() => {});
      }
    }).catch(() => {});
  }, [fetchTeam]);

  // Map of player_id -> their captain-adjusted points for the current GW.
  // Used to show consistent "this gameweek" numbers across the pitch and squad list,
  // so the per-player tiles sum to the team total displayed at the top.
  const gwPointsMap = (gwPoints?.players || []).reduce((acc, p) => {
    acc[p.player_id] = p.captain_adjusted;
    return acc;
  }, {});

  const showSnack = (message, severity = "success") => {
    setSnack({ open: true, message, severity });
  };

  const openAddModal = (pos = null) => {
    setModalPosition(pos);
    setPositionFilter(pos);
    setSearchQuery("");
    setSearchResults([]);
    setModalOpen(true);
  };

  const handleAddPlayer = async (playerId) => {
    setActionLoading(true);
    try {
      const updated = await addPlayerToTeam(playerId);
      setTeam(updated);
      showSnack("Player added to squad!");
      setModalOpen(false);
    } catch (err) {
      showSnack(err.response?.data?.detail || "Failed to add player.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemovePlayer = async (playerId) => {
    setActionLoading(true);
    try {
      const updated = await removePlayerFromTeam(playerId);
      setTeam(updated);
      showSnack("Player removed from squad.");
    } catch (err) {
      showSnack(err.response?.data?.detail || "Failed to remove player.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetCaptain = async (playerId) => {
    setActionLoading(true);
    try {
      const updated = await setCaptain(playerId);
      setTeam(updated);
      showSnack("Captain updated!");
    } catch (err) {
      showSnack(err.response?.data?.detail || "Failed to set captain.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // Search — loads all players when both query and filter are empty (fixes "All" bug)
  const handleSearch = async () => {
    setSearching(true);
    try {
      const params = { limit: 20 };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (positionFilter) params.position = positionFilter;
      const data = await getPlayers(params);
      setSearchResults(data.players || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (modalOpen) {
      const timer = setTimeout(handleSearch, 300);
      return () => clearTimeout(timer);
    }
  }, [searchQuery, positionFilter, modalOpen]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 12 }}>
        <CircularProgress size={28} sx={{ color: "#8b5cf6" }} />
      </Box>
    );
  }

  if (error || !team) {
    return (
      <Box sx={{ textAlign: "center", py: 12 }}>
        <Typography sx={{ color: "#ef4444", fontSize: "0.9rem" }}>
          {error || "Could not load team."}
        </Typography>
      </Box>
    );
  }

  // Group players by position
  const squadByPosition = {};
  for (const pos of positionOrder) squadByPosition[pos] = [];
  for (const tp of team.players) {
    const pos = tp.player.position;
    if (squadByPosition[pos]) squadByPosition[pos].push(tp);
    else squadByPosition[pos] = [tp];
  }

  const squadPlayerIds = new Set(team.players.map((tp) => tp.player.id));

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
            color: "#8b5cf6",
            mb: 0.5,
          }}
        >
          Team Management
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
          {team.name}
        </Typography>
        <Typography sx={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Build your fantasy squad — max 15 players, max 3 from any club, 100m budget
        </Typography>
      </Box>

      {/* Stats Bar */}
      <Box
        className="fade-in stagger-1"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", md: "1fr 1fr 1fr 1fr" },
          gap: 2,
          mb: 3,
          opacity: 0,
        }}
      >
        <StatCard
          icon={<GroupsIcon sx={{ fontSize: 20 }} />}
          label="Squad Size"
          value={`${team.squad_size} / 15`}
          color="#3b82f6"
        />
        <StatCard
          icon={<AccountBalanceWalletIcon sx={{ fontSize: 20 }} />}
          label="Budget Left"
          value={`${team.budget_remaining.toFixed(1)}m`}
          color="#10b981"
        />
        <StatCard
          icon={<EmojiEventsIcon sx={{ fontSize: 20 }} />}
          label={currentGwNum ? `GW ${currentGwNum} Points` : "GW Points"}
          value={gwPoints ? gwPoints.total_points : "—"}
          color="#f59e0b"
        />
        <StatCard
          icon={<StarIcon sx={{ fontSize: 20 }} />}
          label="Captain"
          value={team.players.find((tp) => tp.is_captain)?.player.name || "Not set"}
          color="#a78bfa"
          small
        />
      </Box>

      {/* Football Pitch View */}
      <Box className="fade-in stagger-2" sx={{ mb: 3, opacity: 0 }}>
        <Box className="pitch-container">
          {/* Pitch markings */}
          <Box className="pitch-markings">
            <Box className="pitch-halfway" />
            <Box className="pitch-center-circle" />
            <Box className="pitch-center-dot" />
            <Box className="pitch-penalty-top" />
            <Box className="pitch-goal-top" />
            <Box className="pitch-penalty-bottom" />
            <Box className="pitch-goal-bottom" />
          </Box>

          {/* Player rows */}
          <Box className="pitch-rows">
            {/* FWD row (top) */}
            <PitchRow
              position="FWD"
              players={squadByPosition.FWD}
              maxSlots={maxSlots.FWD}
              color={positionColors.FWD}
              onAdd={() => openAddModal("FWD")}
              onRemove={handleRemovePlayer}
              onCaptain={handleSetCaptain}
              gwPointsMap={gwPointsMap}
              currentGwNum={currentGwNum}
            />
            {/* MID row */}
            <PitchRow
              position="MID"
              players={squadByPosition.MID}
              maxSlots={maxSlots.MID}
              color={positionColors.MID}
              onAdd={() => openAddModal("MID")}
              onRemove={handleRemovePlayer}
              onCaptain={handleSetCaptain}
              gwPointsMap={gwPointsMap}
              currentGwNum={currentGwNum}
            />
            {/* DEF row */}
            <PitchRow
              position="DEF"
              players={squadByPosition.DEF}
              maxSlots={maxSlots.DEF}
              color={positionColors.DEF}
              onAdd={() => openAddModal("DEF")}
              onRemove={handleRemovePlayer}
              onCaptain={handleSetCaptain}
              gwPointsMap={gwPointsMap}
              currentGwNum={currentGwNum}
            />
            {/* GK row (bottom) */}
            <PitchRow
              position="GK"
              players={squadByPosition.GK}
              maxSlots={maxSlots.GK}
              color={positionColors.GK}
              onAdd={() => openAddModal("GK")}
              onRemove={handleRemovePlayer}
              onCaptain={handleSetCaptain}
              gwPointsMap={gwPointsMap}
              currentGwNum={currentGwNum}
            />
          </Box>
        </Box>
      </Box>

      {/* Empty state guidance */}
      {team.squad_size === 0 && (
        <Box
          className="fade-in stagger-3"
          sx={{
            p: 4,
            borderRadius: "var(--radius-lg)",
            border: "1px solid rgba(139, 92, 246, 0.12)",
            backgroundColor: "rgba(139, 92, 246, 0.03)",
            textAlign: "center",
            opacity: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: "1.1rem", mb: 1, fontFamily: '"Sora", sans-serif' }}>
            Your squad is empty
          </Typography>
          <Typography sx={{ fontSize: "0.85rem", color: "var(--text-secondary)", mb: 2 }}>
            Click the <strong style={{ color: "#e8eaff" }}>+</strong> slots on the pitch above to start adding players,
            or use the button below to browse all available players.
          </Typography>
          <Box
            onClick={() => openAddModal(null)}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              px: 3,
              py: 1.2,
              borderRadius: "10px",
              background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
              transition: "all 0.2s",
              "&:hover": {
                boxShadow: "0 4px 20px rgba(139, 92, 246, 0.3)",
                transform: "translateY(-1px)",
              },
            }}
          >
            <AddIcon sx={{ fontSize: 18 }} />
            Browse Players
          </Box>
        </Box>
      )}

      {/* Squad list (below pitch) */}
      {team.squad_size > 0 && (
        <Box className="fade-in stagger-3" sx={{ opacity: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: "1rem", mb: 2, fontFamily: '"Sora", sans-serif' }}>
            Squad List
          </Typography>
          {positionOrder.map((pos) => {
            const players = squadByPosition[pos];
            if (players.length === 0) return null;
            return (
              <Box key={pos} sx={{ mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      backgroundColor: positionColors[pos],
                    }}
                  />
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: positionColors[pos],
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                    }}
                  >
                    {pos === "GK" ? "Goalkeepers" : pos === "DEF" ? "Defenders" : pos === "MID" ? "Midfielders" : "Forwards"}
                    <Typography component="span" sx={{ fontSize: "0.7rem", color: "var(--text-muted)", ml: 1 }}>
                      ({players.length})
                    </Typography>
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {players.map((tp) => (
                    <SquadPlayerRow
                      key={tp.player.id}
                      tp={tp}
                      posColor={positionColors[pos]}
                      onRemove={handleRemovePlayer}
                      onCaptain={handleSetCaptain}
                      actionLoading={actionLoading}
                      gwPointsMap={gwPointsMap}
                    />
                  ))}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Add Player Modal */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            backgroundColor: "#0f1629",
            border: "1px solid rgba(139, 92, 246, 0.15)",
            borderRadius: "16px",
            maxHeight: "80vh",
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pb: 1,
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: "1.1rem", fontFamily: '"Sora", sans-serif' }}>
            Add Player {modalPosition ? `(${modalPosition})` : ""}
          </Typography>
          <IconButton onClick={() => setModalOpen(false)} size="small">
            <CloseIcon sx={{ color: "var(--text-muted)", fontSize: 20 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {/* Search Bar */}
          <TextField
            fullWidth
            size="small"
            placeholder="Search players..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{
              mb: 2,
              "& .MuiOutlinedInput-root": {
                backgroundColor: "rgba(139, 92, 246, 0.04)",
                borderRadius: "10px",
                "& fieldset": { borderColor: "rgba(139, 92, 246, 0.1)" },
                "&:hover fieldset": { borderColor: "rgba(139, 92, 246, 0.2)" },
                "&.Mui-focused fieldset": { borderColor: "#8b5cf6" },
              },
              "& input": {
                color: "#e8eaff",
                fontSize: "0.85rem",
                fontFamily: "Outfit",
              },
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: "var(--text-muted)", fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
          />

          {/* Position filter */}
          <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
            {[null, "GK", "DEF", "MID", "FWD"].map((p) => {
              const isActive = positionFilter === p;
              const activeColor = p ? positionColors[p] : "#a78bfa";
              return (
                <Box
                  key={p || "all"}
                  onClick={() => setPositionFilter(p)}
                  sx={{
                    px: 1.5,
                    py: 0.5,
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    fontFamily: '"JetBrains Mono", monospace',
                    border: `1px solid ${isActive ? activeColor : "rgba(139, 92, 246, 0.1)"}`,
                    backgroundColor: isActive ? activeColor + "15" : "transparent",
                    color: isActive ? activeColor : "var(--text-muted)",
                    transition: "all 0.2s",
                  }}
                >
                  {p || "ALL"}
                </Box>
              );
            })}
          </Box>

          {/* Budget reminder */}
          <Typography
            sx={{
              fontSize: "0.7rem",
              color: "var(--text-muted)",
              mb: 2,
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            Budget: {team.budget_remaining.toFixed(1)}m &middot; Squad: {team.squad_size}/15
          </Typography>

          {/* Results */}
          <Box sx={{ maxHeight: 400, overflow: "auto" }}>
            {searching ? (
              <Box sx={{ textAlign: "center", py: 4 }}>
                <CircularProgress size={22} sx={{ color: "#8b5cf6" }} />
              </Box>
            ) : searchResults.length === 0 ? (
              <Typography
                sx={{
                  textAlign: "center",
                  py: 4,
                  color: "var(--text-muted)",
                  fontSize: "0.85rem",
                }}
              >
                No players found
              </Typography>
            ) : (
              searchResults.map((p) => {
                const inSquad = squadPlayerIds.has(p.id);
                const tooExpensive = p.price > team.budget_remaining;
                const disabled = inSquad || tooExpensive || actionLoading;
                return (
                  <Box
                    key={p.id}
                    onClick={() => !disabled && handleAddPlayer(p.id)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      p: 1.5,
                      borderRadius: "10px",
                      mb: 0.5,
                      cursor: disabled ? "default" : "pointer",
                      opacity: disabled ? 0.4 : 1,
                      transition: "background-color 0.2s",
                      "&:hover": disabled ? {} : { backgroundColor: "rgba(139, 92, 246, 0.06)" },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Box
                        sx={{
                          px: 1,
                          py: 0.3,
                          borderRadius: "4px",
                          backgroundColor: (positionColors[p.position] || "#454870") + "15",
                          border: `1px solid ${(positionColors[p.position] || "#454870")}30`,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: "0.6rem",
                            fontWeight: 700,
                            color: positionColors[p.position] || "#454870",
                            fontFamily: '"JetBrains Mono", monospace',
                          }}
                        >
                          {p.position}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 600, color: "#e8eaff" }}>
                          {p.name}
                        </Typography>
                        <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                          {p.team.name}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ textAlign: "right" }}>
                      <Typography
                        sx={{
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          fontFamily: '"JetBrains Mono", monospace',
                          color: tooExpensive ? "#ef4444" : "#10b981",
                        }}
                      >
                        {p.price.toFixed(1)}m
                      </Typography>
                      {inSquad && (
                        <Typography sx={{ fontSize: "0.6rem", color: "var(--text-muted)" }}>
                          In squad
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })
            )}
          </Box>
        </DialogContent>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack({ ...snack, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snack.severity}
          onClose={() => setSnack({ ...snack, open: false })}
          sx={{
            backgroundColor: snack.severity === "error" ? "#2d1b1b" : "#0f2918",
            color: "#e8eaff",
            border: `1px solid ${snack.severity === "error" ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}`,
          }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

/* ────── Pitch components ────── */

function PitchRow({ position, players, maxSlots: max, color, onAdd, onRemove, onCaptain, gwPointsMap, currentGwNum }) {
  const filledSlots = players.length;
  const emptySlots = Math.max(0, max - filledSlots);

  return (
    <Box className="pitch-row">
      {players.map((tp) => (
        <PitchPlayer
          key={tp.player.id}
          tp={tp}
          color={color}
          onRemove={onRemove}
          onCaptain={onCaptain}
          gwPointsMap={gwPointsMap}
          currentGwNum={currentGwNum}
        />
      ))}
      {Array.from({ length: emptySlots }).map((_, i) => (
        <Box key={`empty-${position}-${i}`} className="pitch-player" onClick={onAdd}>
          <Box className="pitch-empty-slot">
            <AddIcon sx={{ color: "rgba(255,255,255,0.4)", fontSize: 20 }} />
          </Box>
          <Box className="pitch-player-name" sx={{ opacity: 0.5 }}>
            {position}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function PitchPlayer({ tp, color, onRemove, onCaptain, gwPointsMap, currentGwNum }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const lastName = tp.player.name.split(" ").slice(-1)[0];
  const open = Boolean(anchorEl);
  const gwPts = gwPointsMap?.[tp.player.id];

  const handleClick = (e) => {
    setAnchorEl(anchorEl ? null : e.currentTarget);
  };

  const handleClose = () => setAnchorEl(null);

  return (
    <Box className="pitch-player" onClick={handleClick}>
      <Box sx={{ position: "relative" }}>
        <Box
          className="pitch-player-circle"
          sx={{
            border: `3px solid ${color}`,
            backgroundColor: tp.player.photo_url ? "transparent" : color,
          }}
        >
          {tp.player.photo_url ? (
            <img
              src={tp.player.photo_url}
              alt={tp.player.name}
              onError={(e) => {
                e.target.style.display = "none";
                if (e.target.nextSibling) e.target.nextSibling.style.display = "flex";
              }}
            />
          ) : null}
          <Box
            sx={{
              display: tp.player.photo_url ? "none" : "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "100%",
              position: "absolute",
              inset: 0,
            }}
          >
            <Typography sx={{ fontSize: "0.7rem", fontWeight: 800, color: "#fff" }}>
              {lastName.substring(0, 3).toUpperCase()}
            </Typography>
          </Box>
        </Box>
        {/* Captain badge (sibling of circle so overflow:hidden doesn't clip it) */}
        {tp.is_captain && (
          <Box className="pitch-captain-badge">C</Box>
        )}
        {/* Team badge */}
        {tp.player.team?.logo_url && (
          <Box
            component="img"
            src={tp.player.team.logo_url}
            alt=""
            sx={{
              position: "absolute",
              bottom: -2,
              left: -2,
              width: 18,
              height: 18,
              borderRadius: "50%",
              border: "1.5px solid rgba(255,255,255,0.5)",
              backgroundColor: "#fff",
              objectFit: "contain",
              zIndex: 4,
            }}
            onError={(e) => (e.target.style.display = "none")}
          />
        )}
      </Box>
      <Box className="pitch-player-name">{lastName}</Box>
      {gwPts != null && (
        <Box className="pitch-player-pts">{gwPts} pts</Box>
      )}

      {/* Popover detail card */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        transformOrigin={{ vertical: "bottom", horizontal: "center" }}
        slotProps={{
          paper: {
            sx: {
              backgroundColor: "#0f1629",
              border: "1px solid rgba(139,92,246,0.2)",
              borderRadius: "14px",
              p: 2.5,
              minWidth: 220,
              boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
            },
          },
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Player info */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              overflow: "hidden",
              border: `2px solid ${color}`,
              backgroundColor: `${color}20`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {tp.player.photo_url ? (
              <Box
                component="img"
                src={tp.player.photo_url}
                alt=""
                sx={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                onError={(e) => (e.target.style.display = "none")}
              />
            ) : (
              <Typography sx={{ fontSize: "1rem", fontWeight: 800, color }}>
                {tp.player.name.charAt(0)}
              </Typography>
            )}
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: "0.9rem" }}>
              {tp.player.name}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              {tp.player.team?.logo_url && (
                <Box
                  component="img"
                  src={tp.player.team.logo_url}
                  alt=""
                  sx={{ width: 14, height: 14, objectFit: "contain" }}
                  onError={(e) => (e.target.style.display = "none")}
                />
              )}
              <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                {tp.player.team?.name} · {tp.player.position}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Stats row */}
        <Box sx={{ display: "flex", gap: 2, mb: 2, justifyContent: "center" }}>
          <Box sx={{ textAlign: "center" }}>
            <Typography sx={{ fontSize: "1rem", fontWeight: 800, fontFamily: '"JetBrains Mono", monospace', color: "#f59e0b" }}>
              {gwPts ?? "—"}
            </Typography>
            <Typography sx={{ fontSize: "0.6rem", color: "var(--text-muted)" }}>
              {currentGwNum ? `GW ${currentGwNum} Pts` : "GW Pts"}
            </Typography>
          </Box>
          <Box sx={{ textAlign: "center" }}>
            <Typography sx={{ fontSize: "1rem", fontWeight: 800, fontFamily: '"JetBrains Mono", monospace', color: "#a78bfa" }}>
              {tp.player.price?.toFixed(1) ?? "—"}m
            </Typography>
            <Typography sx={{ fontSize: "0.6rem", color: "var(--text-muted)" }}>Price</Typography>
          </Box>
        </Box>

        {/* Actions */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.8 }}>
          <Box
            onClick={(e) => { e.stopPropagation(); onCaptain(tp.player.id); handleClose(); }}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 1,
              borderRadius: "8px",
              cursor: "pointer",
              transition: "background-color 0.15s",
              backgroundColor: tp.is_captain ? "rgba(245,158,11,0.1)" : "transparent",
              border: `1px solid ${tp.is_captain ? "rgba(245,158,11,0.2)" : "rgba(139,92,246,0.08)"}`,
              "&:hover": { backgroundColor: "rgba(245,158,11,0.1)" },
            }}
          >
            {tp.is_captain ? (
              <StarIcon sx={{ fontSize: 16, color: "#f59e0b" }} />
            ) : (
              <StarBorderIcon sx={{ fontSize: 16, color: "var(--text-muted)" }} />
            )}
            <Typography sx={{ fontSize: "0.78rem", fontWeight: 600, color: tp.is_captain ? "#f59e0b" : "var(--text-secondary)" }}>
              {tp.is_captain ? "Captain" : "Set Captain"}
            </Typography>
          </Box>

          <Box
            onClick={(e) => { e.stopPropagation(); onRemove(tp.player.id); handleClose(); }}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 1,
              borderRadius: "8px",
              cursor: "pointer",
              border: "1px solid rgba(239,68,68,0.08)",
              transition: "background-color 0.15s",
              "&:hover": { backgroundColor: "rgba(239,68,68,0.08)" },
            }}
          >
            <PersonRemoveIcon sx={{ fontSize: 16, color: "var(--text-muted)" }} />
            <Typography sx={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Remove
            </Typography>
          </Box>

          <Link to={`/players/${tp.player.id}`} onClick={handleClose}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                px: 1.5,
                py: 1,
                borderRadius: "8px",
                cursor: "pointer",
                border: "1px solid rgba(139,92,246,0.08)",
                transition: "background-color 0.15s",
                "&:hover": { backgroundColor: "rgba(139,92,246,0.06)" },
              }}
            >
              <OpenInNewIcon sx={{ fontSize: 16, color: "#a78bfa" }} />
              <Typography sx={{ fontSize: "0.78rem", fontWeight: 600, color: "#a78bfa" }}>
                View Full Stats
              </Typography>
            </Box>
          </Link>
        </Box>
      </Popover>
    </Box>
  );
}

/* ────── Shared components ────── */

function StatCard({ icon, label, value, color, small }) {
  return (
    <Box
      sx={{
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-card)",
        p: 2.5,
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      <Box sx={{ color, display: "flex", alignItems: "center", gap: 1 }}>
        {icon}
        <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)", fontWeight: 500 }}>
          {label}
        </Typography>
      </Box>
      <Typography
        sx={{
          fontSize: small ? "0.85rem" : "1.3rem",
          fontWeight: 800,
          fontFamily: '"JetBrains Mono", monospace',
          color: "#e8eaff",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

function SquadPlayerRow({ tp, posColor, onRemove, onCaptain, actionLoading, gwPointsMap }) {
  const gwPts = gwPointsMap?.[tp.player.id];
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        p: 2,
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-card)",
        transition: "border-color 0.2s",
        "&:hover": { borderColor: "rgba(139, 92, 246, 0.15)" },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "10px",
            background: `${posColor}12`,
            border: `1px solid ${posColor}25`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Typography sx={{ fontSize: "1rem", fontWeight: 800, color: posColor }}>
            {tp.player.name.charAt(0)}
          </Typography>
        </Box>
        <Box>
          <Link to={`/players/${tp.player.id}`}>
            <Typography
              sx={{
                fontSize: "0.9rem",
                fontWeight: 600,
                color: "#e8eaff",
                transition: "color 0.2s",
                "&:hover": { color: "#a78bfa" },
              }}
            >
              {tp.player.name}
              {tp.is_captain && (
                <Typography
                  component="span"
                  sx={{
                    ml: 1,
                    fontSize: "0.6rem",
                    fontWeight: 700,
                    color: "#f59e0b",
                    backgroundColor: "rgba(245,158,11,0.1)",
                    px: 0.8,
                    py: 0.2,
                    borderRadius: "4px",
                    border: "1px solid rgba(245,158,11,0.2)",
                  }}
                >
                  C
                </Typography>
              )}
            </Typography>
          </Link>
          <Typography sx={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
            {tp.player.team.name}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {gwPts != null && (
          <Box sx={{ textAlign: "right", mr: 1 }}>
            <Typography
              sx={{
                fontSize: "0.85rem",
                fontWeight: 700,
                fontFamily: '"JetBrains Mono", monospace',
                color: "#f59e0b",
              }}
            >
              {gwPts}
            </Typography>
            <Typography sx={{ fontSize: "0.55rem", color: "var(--text-muted)" }}>pts</Typography>
          </Box>
        )}
        <Typography
          sx={{
            fontSize: "0.85rem",
            fontWeight: 700,
            fontFamily: '"JetBrains Mono", monospace',
            color: "var(--text-secondary)",
            mr: 1,
          }}
        >
          {tp.player.price.toFixed(1)}m
        </Typography>

        <IconButton
          size="small"
          onClick={() => onCaptain(tp.player.id)}
          disabled={actionLoading}
          title={tp.is_captain ? "Captain" : "Set as captain"}
          sx={{
            color: tp.is_captain ? "#f59e0b" : "var(--text-muted)",
            "&:hover": { color: "#f59e0b" },
          }}
        >
          {tp.is_captain ? <StarIcon sx={{ fontSize: 18 }} /> : <StarBorderIcon sx={{ fontSize: 18 }} />}
        </IconButton>

        <IconButton
          size="small"
          onClick={() => onRemove(tp.player.id)}
          disabled={actionLoading}
          title="Remove from squad"
          sx={{ color: "var(--text-muted)", "&:hover": { color: "#ef4444" } }}
        >
          <PersonRemoveIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>
    </Box>
  );
}

export default MyTeam;
