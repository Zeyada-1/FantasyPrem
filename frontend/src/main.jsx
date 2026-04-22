import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import App from "./App.jsx";
import "./index.css";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#8b5cf6" },
    secondary: { main: "#f59e0b" },
    background: {
      default: "#070b18",
      paper: "#0f1629",
    },
    text: {
      primary: "#e8eaff",
      secondary: "#7c7fa8",
    },
    success: { main: "#10b981" },
    error: { main: "#ef4444" },
    warning: { main: "#f59e0b" },
    info: { main: "#3b82f6" },
    divider: "rgba(139, 92, 246, 0.08)",
  },
  typography: {
    fontFamily: '"Outfit", "Sora", sans-serif',
    h1: { fontFamily: '"Sora", sans-serif', fontWeight: 800, letterSpacing: "-0.03em" },
    h2: { fontFamily: '"Sora", sans-serif', fontWeight: 700, letterSpacing: "-0.02em" },
    h3: { fontFamily: '"Sora", sans-serif', fontWeight: 700, letterSpacing: "-0.01em" },
    h4: { fontFamily: '"Sora", sans-serif', fontWeight: 700, letterSpacing: "-0.01em" },
    h5: { fontFamily: '"Sora", sans-serif', fontWeight: 600 },
    h6: { fontFamily: '"Sora", sans-serif', fontWeight: 600 },
    subtitle1: { fontWeight: 500, color: "#7c7fa8" },
    subtitle2: { fontWeight: 500, color: "#7c7fa8", fontSize: "0.8rem", letterSpacing: "0.08em", textTransform: "uppercase" },
    body1: { fontWeight: 400 },
    body2: { fontWeight: 400, color: "#7c7fa8" },
    button: { fontWeight: 600, letterSpacing: "0.02em" },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage: "none",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "#0f1629",
          border: "1px solid rgba(139, 92, 246, 0.08)",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "#0f1629",
          border: "1px solid rgba(139, 92, 246, 0.08)",
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          "&:hover": {
            borderColor: "rgba(139, 92, 246, 0.2)",
            boxShadow: "0 0 30px rgba(139, 92, 246, 0.06)",
            transform: "translateY(-2px)",
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 8,
          fontWeight: 600,
          fontFamily: '"Sora", sans-serif',
        },
        containedPrimary: {
          background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
          color: "#ffffff",
          "&:hover": {
            background: "linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: "0.7rem",
          letterSpacing: "0.05em",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: "rgba(139, 92, 246, 0.08)",
          fontFamily: '"Outfit", sans-serif',
        },
        head: {
          fontWeight: 600,
          fontSize: "0.75rem",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#7c7fa8",
          backgroundColor: "#0b1022",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            backgroundColor: "#0b1022",
            "& fieldset": {
              borderColor: "rgba(139, 92, 246, 0.12)",
            },
            "&:hover fieldset": {
              borderColor: "rgba(139, 92, 246, 0.3)",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#8b5cf6",
            },
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          backgroundColor: "#0b1022",
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: "#0f1629",
          border: "1px solid rgba(139, 92, 246, 0.15)",
          borderRadius: 16,
        },
      },
    },
  },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
