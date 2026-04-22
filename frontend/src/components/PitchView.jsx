import { Box, Typography } from "@mui/material";
import { Link } from "react-router-dom";

const positionColors = {
  GK: "#f59e0b",
  DEF: "#3b82f6",
  MID: "#8b5cf6",
  FWD: "#ef4444",
};

const positionOrder = ["FWD", "MID", "DEF", "GK"];

/**
 * Read-only pitch formation view.
 * Displays players in a football pitch layout with photos and badges.
 *
 * Props:
 *   players: Array<{ player_id, player_name, position, photo_url?, team_logo_url?, total_points?, predicted_score? }>
 *   title: string
 *   subtitle: string
 *   pointsKey: string (which field to show as points, default "total_points")
 *   linkToPlayer: boolean (wrap in Link to player detail, default true)
 */
export default function PitchView({
  players = [],
  title,
  subtitle,
  pointsKey = "total_points",
  linkToPlayer = true,
}) {
  // Group by position
  const grouped = {};
  for (const pos of positionOrder) grouped[pos] = [];
  for (const p of players) {
    if (grouped[p.position]) grouped[p.position].push(p);
  }

  return (
    <Box
      sx={{
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-card)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      {title && (
        <Box
          sx={{
            px: 3,
            py: 2,
            borderBottom: "1px solid var(--border-subtle)",
            background:
              "linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(99,102,241,0.03) 100%)",
          }}
        >
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: "1rem",
              fontFamily: '"Sora", sans-serif',
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      )}

      {/* Pitch */}
      <Box
        sx={{
          position: "relative",
          maxWidth: 520,
          mx: "auto",
          my: 2,
          borderRadius: "12px",
          overflow: "hidden",
          background:
            "repeating-linear-gradient(0deg, #1a5c2a 0px, #1a5c2a 40px, #1d6930 40px, #1d6930 80px)",
          border: "3px solid rgba(255,255,255,0.15)",
        }}
      >
        {/* Pitch markings overlay */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          {/* Halfway line */}
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "10%",
              right: "10%",
              height: "1px",
              backgroundColor: "rgba(255,255,255,0.18)",
            }}
          />
          {/* Center circle */}
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: 70,
              height: 70,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.15)",
            }}
          />
          {/* Center dot */}
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: "rgba(255,255,255,0.2)",
            }}
          />
        </Box>

        {/* Rows */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            py: 3,
            px: 2,
            minHeight: 420,
          }}
        >
          {positionOrder.map((pos) => (
            <Box
              key={pos}
              sx={{
                display: "flex",
                justifyContent: "space-evenly",
                alignItems: "center",
                gap: 1,
                py: 1,
              }}
            >
              {grouped[pos].map((p) => (
                <PitchPlayer
                  key={p.player_id}
                  player={p}
                  color={positionColors[p.position]}
                  pointsKey={pointsKey}
                  linkToPlayer={linkToPlayer}
                />
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

function PitchPlayer({ player, color, pointsKey, linkToPlayer }) {
  const lastName = player.player_name.split(" ").slice(-1)[0];
  const pts = player[pointsKey];

  const content = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        minWidth: 68,
        cursor: linkToPlayer ? "pointer" : "default",
        transition: "transform 0.2s",
        "&:hover": linkToPlayer ? { transform: "translateY(-3px)" } : {},
      }}
    >
      {/* Player circle with photo */}
      <Box
        sx={{
          position: "relative",
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: `3px solid ${color}`,
          backgroundColor: `${color}20`,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 3px 12px rgba(0,0,0,0.35)`,
        }}
      >
        {player.photo_url ? (
          <Box
            component="img"
            src={player.photo_url}
            alt={player.player_name}
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top center",
            }}
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "flex";
            }}
          />
        ) : null}
        <Box
          sx={{
            display: player.photo_url ? "none" : "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
            position: "absolute",
            inset: 0,
            backgroundColor: color,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.7rem",
              fontWeight: 800,
              color: "#fff",
              fontFamily: '"JetBrains Mono", monospace',
            }}
          >
            {lastName.substring(0, 3).toUpperCase()}
          </Typography>
        </Box>

        {/* Team badge */}
        {player.team_logo_url && (
          <Box
            component="img"
            src={player.team_logo_url}
            alt=""
            sx={{
              position: "absolute",
              bottom: -2,
              right: -2,
              width: 18,
              height: 18,
              borderRadius: "50%",
              border: "1.5px solid rgba(255,255,255,0.5)",
              backgroundColor: "#fff",
              objectFit: "contain",
              zIndex: 3,
            }}
            onError={(e) => (e.target.style.display = "none")}
          />
        )}
      </Box>

      {/* Name */}
      <Box
        sx={{
          mt: 0.5,
          px: 0.8,
          py: 0.2,
          borderRadius: "4px",
          backgroundColor: "rgba(0,0,0,0.65)",
          maxWidth: 80,
        }}
      >
        <Typography
          sx={{
            fontSize: "0.6rem",
            fontWeight: 700,
            color: "#fff",
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {lastName}
        </Typography>
      </Box>

      {/* Points */}
      {pts != null && (
        <Box
          sx={{
            mt: 0.2,
            px: 0.6,
            py: 0.1,
            borderRadius: "3px",
            backgroundColor: "rgba(245,158,11,0.15)",
            border: "1px solid rgba(245,158,11,0.3)",
          }}
        >
          <Typography
            sx={{
              fontSize: "0.58rem",
              fontWeight: 700,
              fontFamily: '"JetBrains Mono", monospace',
              color: "#f59e0b",
            }}
          >
            {typeof pts === "number" ? pts.toFixed(pts % 1 ? 1 : 0) : pts}
          </Typography>
        </Box>
      )}
    </Box>
  );

  if (linkToPlayer) {
    return <Link to={`/players/${player.player_id}`}>{content}</Link>;
  }
  return content;
}
