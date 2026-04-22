import { useEffect, useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import { getCurrentGameweek } from "./api/client";
import Dashboard from "./pages/Dashboard";
import Players from "./pages/Players";
import PlayerDetail from "./pages/PlayerDetail";
import MyTeam from "./pages/MyTeam";
import Recommendations from "./pages/Recommendations";
import ScoringRules from "./pages/ScoringRules";
import Fixtures from "./pages/Fixtures";

const navItems = [
  { label: "Dashboard", path: "/" },
  { label: "Fixtures", path: "/fixtures" },
  { label: "Players", path: "/players" },
  { label: "My Team", path: "/my-team" },
  { label: "AI Picks", path: "/recommendations" },
  { label: "Rules", path: "/rules" },
];

function NavLink({ to, label, active }) {
  return (
    <Link to={to}>
      <Box
        sx={{
          px: 2,
          py: 1,
          position: "relative",
          color: active ? "#a78bfa" : "#7c7fa8",
          fontWeight: active ? 700 : 500,
          fontSize: "0.875rem",
          fontFamily: '"Sora", sans-serif',
          letterSpacing: "0.01em",
          transition: "color 0.2s ease",
          "&:hover": { color: "#e8eaff" },
          "&::after": active
            ? {
                content: '""',
                position: "absolute",
                bottom: -1,
                left: "50%",
                transform: "translateX(-50%)",
                width: 20,
                height: 3,
                borderRadius: 2,
                background: "linear-gradient(90deg, #8b5cf6, #6366f1)",
              }
            : {},
        }}
      >
        {label}
      </Box>
    </Link>
  );
}

function App() {
  const location = useLocation();
  const [gwData, setGwData] = useState(null);

  useEffect(() => {
    getCurrentGameweek().then(setGwData).catch(() => {});
  }, []);

  const currentGw = gwData?.current;
  const nextGw = gwData?.next;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", position: "relative", zIndex: 1 }}>
      {/* Navigation */}
      <Box
        component="nav"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: { xs: 2, md: 4 },
          py: 2,
          borderBottom: "1px solid rgba(139, 92, 246, 0.08)",
          backdropFilter: "blur(20px)",
          backgroundColor: "rgba(7, 11, 24, 0.85)",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        {/* Logo */}
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: "10px",
              background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.1rem",
              fontWeight: 900,
              color: "#fff",
              fontFamily: '"Sora", sans-serif',
              boxShadow: "0 4px 15px rgba(139, 92, 246, 0.3)",
            }}
          >
            XI
          </Box>
          <Box>
            <Typography
              sx={{
                fontSize: "1.15rem",
                fontWeight: 800,
                lineHeight: 1.1,
                fontFamily: '"Sora", sans-serif',
                background: "linear-gradient(135deg, #e8eaff 0%, #a78bfa 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              FantasyXI
            </Typography>
            <Typography
              sx={{
                fontSize: "0.55rem",
                fontWeight: 500,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "#454870",
                lineHeight: 1,
              }}
            >
              Premier League
            </Typography>
          </Box>
        </Link>

        {/* Nav Links */}
        <Box sx={{ display: { xs: "none", md: "flex" }, gap: 0.5, alignItems: "center" }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              label={item.label}
              active={
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.path)
              }
            />
          ))}
        </Box>

        {/* Right side */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {currentGw && (
            <Link to="/fixtures">
              <Box
                sx={{
                  px: 1.5,
                  py: 0.5,
                  borderRadius: "6px",
                  border: `1px solid ${currentGw.finished ? "rgba(16,185,129,0.25)" : "rgba(245,158,11,0.25)"}`,
                  backgroundColor: currentGw.finished ? "rgba(16,185,129,0.06)" : "rgba(245,158,11,0.06)",
                  display: "flex",
                  alignItems: "center",
                  gap: 0.8,
                  cursor: "pointer",
                  transition: "all 0.2s",
                  "&:hover": { borderColor: currentGw.finished ? "rgba(16,185,129,0.4)" : "rgba(245,158,11,0.4)" },
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: currentGw.finished ? "#10b981" : "#f59e0b",
                    fontFamily: '"JetBrains Mono", monospace',
                  }}
                >
                  GW {currentGw.number}
                </Typography>
                {currentGw.finished && (
                  <Typography sx={{ fontSize: "0.6rem", color: "#10b981" }}>
                    FINAL
                  </Typography>
                )}
              </Box>
            </Link>
          )}
          {nextGw && nextGw.deadline_time && (
            <Box
              sx={{
                px: 1.5,
                py: 0.5,
                borderRadius: "6px",
                border: "1px solid rgba(139,92,246,0.15)",
                backgroundColor: "rgba(139,92,246,0.04)",
                display: { xs: "none", lg: "block" },
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.6rem",
                  fontWeight: 500,
                  color: "var(--text-muted)",
                  lineHeight: 1.3,
                }}
              >
                GW {nextGw.number} deadline
              </Typography>
              <Typography
                sx={{
                  fontSize: "0.65rem",
                  fontWeight: 600,
                  color: "#a78bfa",
                  fontFamily: '"JetBrains Mono", monospace',
                }}
              >
                {new Date(nextGw.deadline_time).toLocaleString("en-GB", {
                  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                })}
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          maxWidth: 1200,
          width: "100%",
          mx: "auto",
          px: { xs: 2, md: 4 },
          py: 4,
        }}
      >
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/players" element={<Players />} />
          <Route path="/players/:id" element={<PlayerDetail />} />
          <Route path="/my-team" element={<MyTeam />} />
          <Route path="/recommendations" element={<Recommendations />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/rules" element={<ScoringRules />} />
        </Routes>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          py: 3,
          px: 4,
          borderTop: "1px solid rgba(139, 92, 246, 0.08)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography sx={{ fontSize: "0.75rem", color: "#454870" }}>
          FantasyXI — CS Final Year Project
        </Typography>
        <Typography sx={{ fontSize: "0.75rem", color: "#454870" }}>
          Premier League 2024/25
        </Typography>
      </Box>
    </Box>
  );
}

export default App;
