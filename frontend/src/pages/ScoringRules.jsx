import { Box, Typography } from "@mui/material";
import SportsSoccerIcon from "@mui/icons-material/SportsSoccer";
import StarIcon from "@mui/icons-material/Star";
import ShieldIcon from "@mui/icons-material/Shield";

function RuleRow({ action, gk, def, mid, fwd, highlight }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "2.5fr 0.8fr 0.8fr 0.8fr 0.8fr",
        px: 3,
        py: 1.3,
        borderBottom: "1px solid var(--border-subtle)",
        alignItems: "center",
        transition: "background-color 0.15s",
        "&:last-child": { borderBottom: "none" },
        "&:hover": { backgroundColor: "var(--bg-card-hover)" },
        ...(highlight && {
          backgroundColor: "rgba(139, 92, 246, 0.03)",
        }),
      }}
    >
      <Typography sx={{ fontSize: "0.85rem", fontWeight: 500, color: "#e8eaff" }}>
        {action}
      </Typography>
      {[gk, def, mid, fwd].map((val, i) => (
        <Typography
          key={i}
          sx={{
            fontSize: "0.8rem",
            fontWeight: 700,
            fontFamily: '"JetBrains Mono", monospace',
            textAlign: "center",
            color:
              val === "—"
                ? "var(--text-muted)"
                : typeof val === "string" && val.startsWith("-")
                ? "#ef4444"
                : typeof val === "string" && val.startsWith("+")
                ? "#10b981"
                : "#e8eaff",
          }}
        >
          {val}
        </Typography>
      ))}
    </Box>
  );
}

function SectionHeader({ columns }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "2.5fr 0.8fr 0.8fr 0.8fr 0.8fr",
        px: 3,
        py: 1.2,
        borderBottom: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-surface)",
      }}
    >
      {columns.map((col) => (
        <Typography
          key={col}
          sx={{
            fontSize: "0.7rem",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: col === "Action" ? "var(--text-secondary)" : "var(--text-muted)",
            textAlign: col === "Action" ? "left" : "center",
          }}
        >
          {col}
        </Typography>
      ))}
    </Box>
  );
}

function ScoringRules() {
  return (
    <Box>
      {/* Header */}
      <Box className="fade-in" sx={{ mb: 4, opacity: 0 }}>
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
          Scoring System
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
          How Points Work
        </Typography>
        <Typography sx={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Your total points = Official FPL points + Our extra bonus points
        </Typography>
      </Box>

      {/* Formula Banner */}
      <Box
        className="fade-in stagger-1"
        sx={{
          p: 3,
          mb: 4,
          borderRadius: "var(--radius-lg)",
          border: "1px solid rgba(139, 92, 246, 0.15)",
          background: "linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(99,102,241,0.04) 100%)",
          textAlign: "center",
          opacity: 0,
        }}
      >
        <Typography sx={{
          fontSize: "1.1rem",
          fontWeight: 700,
          fontFamily: '"Sora", sans-serif',
          color: "#e8eaff",
          mb: 1,
        }}>
          Total Points = FPL Points + Extra Bonus Points
        </Typography>
        <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", maxWidth: 500, mx: "auto", lineHeight: 1.6 }}>
          We take every player's real Fantasy Premier League points, then add position-specific
          bonuses that reward underappreciated actions like tackles, recoveries, and creativity.
        </Typography>
      </Box>

      {/* Section 1: Standard FPL Points */}
      <Box
        className="fade-in stagger-2"
        sx={{
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-subtle)",
          backgroundColor: "var(--bg-card)",
          overflow: "hidden",
          mb: 4,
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
            gap: 1.5,
          }}
        >
          <Box sx={{
            width: 36,
            height: 36,
            borderRadius: "8px",
            background: "rgba(59, 130, 246, 0.1)",
            border: "1px solid rgba(59, 130, 246, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            <SportsSoccerIcon sx={{ color: "#3b82f6", fontSize: 20 }} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
              Standard FPL Points
            </Typography>
            <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Official Fantasy Premier League scoring rules
            </Typography>
          </Box>
        </Box>

        <SectionHeader columns={["Action", "GK", "DEF", "MID", "FWD"]} />

        {/* Playing Time */}
        <RuleRow action="Playing 1-59 minutes" gk="1" def="1" mid="1" fwd="1" />
        <RuleRow action="Playing 60+ minutes" gk="2" def="2" mid="2" fwd="2" />

        {/* Goals */}
        <RuleRow action="Goal scored" gk="6" def="6" mid="5" fwd="4" highlight />
        <RuleRow action="Assist" gk="3" def="3" mid="3" fwd="3" />

        {/* Clean sheets */}
        <RuleRow action="Clean sheet (no goals conceded)" gk="4" def="4" mid="1" fwd="—" highlight />

        {/* Saves */}
        <RuleRow action="Every 3 saves" gk="1" def="—" mid="—" fwd="—" />
        <RuleRow action="Penalty save" gk="5" def="5" mid="5" fwd="5" />

        {/* Penalties */}
        <RuleRow action="Penalty miss" gk="-2" def="-2" mid="-2" fwd="-2" />

        {/* Goals conceded */}
        <RuleRow action="Every 2 goals conceded" gk="-1" def="-1" mid="—" fwd="—" />

        {/* Cards */}
        <RuleRow action="Yellow card" gk="-1" def="-1" mid="-1" fwd="-1" />
        <RuleRow action="Red card" gk="-3" def="-3" mid="-3" fwd="-3" />

        {/* Other */}
        <RuleRow action="Own goal" gk="-2" def="-2" mid="-2" fwd="-2" />
        <RuleRow action="Bonus points (best 3 per match)" gk="1-3" def="1-3" mid="1-3" fwd="1-3" highlight />
      </Box>

      {/* Section 2: Our Extra Bonus Points */}
      <Box
        className="fade-in stagger-3"
        sx={{
          borderRadius: "var(--radius-lg)",
          border: "1px solid rgba(139, 92, 246, 0.12)",
          backgroundColor: "var(--bg-card)",
          overflow: "hidden",
          mb: 4,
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
            gap: 1.5,
            background: "linear-gradient(135deg, rgba(139,92,246,0.06) 0%, transparent 100%)",
          }}
        >
          <Box sx={{
            width: 36,
            height: 36,
            borderRadius: "8px",
            background: "rgba(139, 92, 246, 0.12)",
            border: "1px solid rgba(139, 92, 246, 0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            <StarIcon sx={{ color: "#a78bfa", fontSize: 20 }} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: '"Sora", sans-serif' }}>
              Our Extra Bonus Points
            </Typography>
            <Typography sx={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              Extra points added on top of FPL points — rewarding the "glue players"
            </Typography>
          </Box>
        </Box>

        <SectionHeader columns={["Action", "GK", "DEF", "MID", "FWD"]} />

        {/* Tackles */}
        <RuleRow action="2+ tackles in a game" gk="—" def="—" mid="—" fwd="+1" />
        <RuleRow action="3+ tackles in a game" gk="—" def="+1" mid="+1" fwd="—" highlight />
        <RuleRow action="6+ tackles in a game (extra)" gk="—" def="+1" mid="—" fwd="—" />

        {/* CBI */}
        <RuleRow action="8+ clearances / blocks / interceptions" gk="—" def="+1" mid="—" fwd="—" highlight />

        {/* Recoveries */}
        <RuleRow action="3+ recoveries" gk="—" def="—" mid="—" fwd="+1" />
        <RuleRow action="5+ recoveries" gk="—" def="+1" mid="+1" fwd="—" highlight />

        {/* Creativity & Influence */}
        <RuleRow action="High creativity (35+)" gk="—" def="—" mid="+1" fwd="—" />
        <RuleRow action="High influence (40+)" gk="—" def="—" mid="+1" fwd="—" />

        {/* GK specific */}
        <RuleRow action="4+ saves" gk="+1" def="—" mid="—" fwd="—" />
        <RuleRow action="7+ saves (extra)" gk="+1" def="—" mid="—" fwd="—" highlight />
        <RuleRow action="xG prevention 1.0+ (conceded fewer goals than expected)" gk="+1" def="—" mid="—" fwd="—" />

        {/* Discipline penalties */}
        <RuleRow action="Yellow card (penalty)" gk="-1" def="-1" mid="-1" fwd="-1" />
        <RuleRow action="Red card (penalty)" gk="-3" def="-3" mid="-3" fwd="-3" />
      </Box>

      {/* Explanation cards */}
      <Box
        className="fade-in stagger-4"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 3,
          opacity: 0,
        }}
      >
        {/* Why extra points? */}
        <Box
          sx={{
            p: 3,
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <Typography sx={{
            fontWeight: 700,
            fontSize: "0.95rem",
            mb: 1.5,
            fontFamily: '"Sora", sans-serif',
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}>
            <StarIcon sx={{ fontSize: 18, color: "#f59e0b" }} />
            Why Extra Points?
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
            Traditional FPL mainly rewards goals and assists. But football is a team game — defenders
            who make crucial tackles, midfielders who press relentlessly, and goalkeepers who make
            incredible saves all deserve recognition. Our extra points system rewards these "glue player"
            contributions that hold teams together.
          </Typography>
        </Box>

        {/* How it adds up */}
        <Box
          sx={{
            p: 3,
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            backgroundColor: "var(--bg-card)",
          }}
        >
          <Typography sx={{
            fontWeight: 700,
            fontSize: "0.95rem",
            mb: 1.5,
            fontFamily: '"Sora", sans-serif',
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}>
            <ShieldIcon sx={{ fontSize: 18, color: "#3b82f6" }} />
            How It Adds Up
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
            Most players earn 0-2 extra points per gameweek. Standout defensive or creative performances
            can earn up to 4 extra points in a single game. Over a full season, this can mean 30-50 extra
            points for the hardest-working players — enough to change your squad strategy.
          </Typography>
          <Box sx={{ mt: 2, display: "flex", gap: 2, flexWrap: "wrap" }}>
            {[
              { label: "Typical Extra/GW", value: "0-2" },
              { label: "Max Extra/GW", value: "4+" },
              { label: "Season Impact", value: "30-50" },
            ].map((stat) => (
              <Box key={stat.label} sx={{ textAlign: "center" }}>
                <Typography sx={{ fontSize: "1.1rem", fontWeight: 800, fontFamily: '"JetBrains Mono", monospace', color: "#a78bfa" }}>
                  {stat.value}
                </Typography>
                <Typography sx={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>
                  {stat.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default ScoringRules;
