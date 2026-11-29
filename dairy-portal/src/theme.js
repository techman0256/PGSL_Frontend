import { createTheme, alpha } from "@mui/material/styles";

// Brand palette — royal blue on a deep navy chrome with cool neutrals.
const brand = {
  main: "#2563EB",
  dark: "#1D4ED8",
  light: "#3B82F6",
  soft: "#EFF6FF",
};

const fontFamily = [
  '"Inter"',
  '"Segoe UI"',
  "Roboto",
  '"Helvetica Neue"',
  "Arial",
  "sans-serif",
].join(",");

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: brand.main, dark: brand.dark, light: brand.light, contrastText: "#FFFFFF" },
    secondary: { main: "#0F1E3D", contrastText: "#FFFFFF" },
    success: { main: "#15803D" },
    warning: { main: "#B45309" },
    error: { main: "#DC2626" },
    info: { main: "#0369A1" },
    background: { default: "#F3F5FA", paper: "#FFFFFF" },
    text: { primary: "#0F1E3D", secondary: "#475569", disabled: "#9CA3AF" },
    divider: "#E5E7EB",
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily,
    fontSize: 14,
    htmlFontSize: 16,
    body1: { fontSize: "0.9rem", lineHeight: 1.55 },
    body2: { fontSize: "0.85rem", lineHeight: 1.5 },
    h4: { fontWeight: 700, letterSpacing: "-0.02em" },
    h5: { fontWeight: 700, letterSpacing: "-0.015em" },
    h6: { fontWeight: 600, letterSpacing: "-0.01em" },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "#F3F5FA",
          WebkitFontSmoothing: "antialiased",
        },
        "*::-webkit-scrollbar": { width: 10, height: 10 },
        "*::-webkit-scrollbar-thumb": {
          backgroundColor: "#CBD5E1",
          borderRadius: 8,
          border: "2px solid transparent",
          backgroundClip: "content-box",
        },
        "*::-webkit-scrollbar-thumb:hover": { backgroundColor: "#94A3B8" },
        "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
        outlined: { borderColor: "#E5E7EB" },
      },
      variants: [
        {
          props: { elevation: 0 },
          style: {
            boxShadow: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
          },
        },
      ],
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          textTransform: "none",
          fontWeight: 600,
          transition: "background-color .15s ease, box-shadow .15s ease, transform .05s ease",
          "&:active": { transform: "translateY(1px)" },
        },
        containedPrimary: {
          boxShadow: `0 1px 2px ${alpha(brand.dark, 0.25)}`,
          "&:hover": { boxShadow: `0 4px 12px ${alpha(brand.main, 0.28)}` },
        },
        outlined: { borderColor: "#D1D5DB" },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8, transition: "background-color .15s ease, color .15s ease" },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: "#FFFFFF",
          transition: "box-shadow .15s ease",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#D7DCE0" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#94A3B8" },
          "&.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(brand.main, 0.12)}` },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: brand.main, borderWidth: 1 },
          "&.Mui-error.Mui-focused": { boxShadow: "0 0 0 3px rgba(220, 38, 38, 0.12)" },
          "&.Mui-disabled": { backgroundColor: "#F6F7F8" },
        },
        input: { color: "#111827" },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        input: { "&::placeholder": { color: "#9CA3AF", opacity: 1 } },
      },
    },
    MuiFormHelperText: {
      styleOverrides: { root: { fontSize: "12px", marginLeft: 2 } },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 10,
          border: "1px solid #E5E7EB",
          boxShadow: "0 10px 30px rgba(16, 24, 40, 0.12)",
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          margin: "2px 6px",
          "&.Mui-selected": { backgroundColor: brand.soft },
          "&.Mui-selected:hover": { backgroundColor: "#DBEAFE" },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottomColor: "#EEF0F2" },
        head: {
          backgroundColor: "#F8FAFC",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          whiteSpace: "nowrap",
          borderBottomColor: "#E5E7EB",
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background-color .12s ease",
          "&.MuiTableRow-hover:hover": { backgroundColor: "#F5F8FF" },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, borderRadius: 6 } },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 10, alignItems: "center" },
        filled: { boxShadow: "0 8px 24px rgba(16, 24, 40, 0.18)" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 14,
          boxShadow: "0 24px 48px rgba(16, 24, 40, 0.18)",
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontWeight: 700 } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: "#1F2937", fontSize: "12px", borderRadius: 6, padding: "6px 10px" },
        arrow: { color: "#1F2937" },
      },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: "none", fontWeight: 600 } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 4 } },
    },
  },
});

export default theme;
