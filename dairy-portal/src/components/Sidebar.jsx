import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Box,
} from "@mui/material";

import GridViewOutlinedIcon from "@mui/icons-material/GridViewOutlined";
import LocalDrinkOutlinedIcon from "@mui/icons-material/LocalDrinkOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import LocalDrinkIcon from "@mui/icons-material/LocalDrink";

import { NavLink } from "react-router-dom";
import useAuth from "../context/useAuth";
import { canAccessModule } from "../auth/roleAccess";

export const drawerWidth = 240;
const sidebarBg = "#0F1E3D";
const textMuted = "rgba(226, 232, 240, 0.78)";

const menuItems = [
  { text: "Dashboard", path: "/dashboard", module: "dashboard", icon: <GridViewOutlinedIcon /> },
  { text: "Milk Reception", path: "/milk-reception", module: "milk-reception", icon: <LocalDrinkOutlinedIcon /> },
  { text: "Quality Testing", path: "/quality-testing", module: "quality-testing", icon: <ScienceOutlinedIcon /> },
  { text: "Raw Milk Storage", path: "/raw-milk-storage", module: "raw-milk-storage", icon: <StorageOutlinedIcon /> },
  { text: "Processing", path: "/processing", module: "processing", icon: <LightModeOutlinedIcon /> },
  { text: "Inventory", path: "/inventory", module: "inventory", icon: <Inventory2OutlinedIcon /> },
  { text: "Dispatch", path: "/dispatch", module: "dispatch", icon: <LocalShippingOutlinedIcon /> },
  { text: "Traceability", path: "/traceability", module: "traceability", icon: <AccountTreeOutlinedIcon /> },
  { text: "User Management", path: "/users", module: "users", icon: <PeopleAltOutlinedIcon /> },
];

export default function Sidebar() {
  const { user } = useAuth();
  const visibleMenuItems = menuItems.filter((item) =>
    canAccessModule(user?.role, item.module)
  );

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          height: "100vh",
          boxSizing: "border-box",
          bgcolor: sidebarBg,
          color: "#E2E8F0",
          borderRight: "none",
          overflowX: "hidden",
        },
      }}
    >
      {/* Brand */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 3, pb: 2.5 }}>
        <Box
          sx={{
            width: 42,
            height: 42,
            borderRadius: "11px",
            bgcolor: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            flexShrink: 0,
            boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
          }}
        >
          <LocalDrinkIcon sx={{ fontSize: 22 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{ fontSize: 18, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.15, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}
          >
            PGSL Dairy
          </Typography>
          <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: "rgba(226, 232, 240, 0.6)", lineHeight: 1.3, whiteSpace: "nowrap" }}>
            Plant Portal
          </Typography>
        </Box>
      </Box>

      <Box sx={{ px: 1.75, pt: 1 }}>
        <Typography
          sx={{
            fontSize: 11.5,
            fontWeight: 700,
            color: "rgba(226, 232, 240, 0.55)",
            letterSpacing: "0.1em",
            px: 1,
            mb: 1.25,
          }}
        >
          MAIN MENU
        </Typography>

        <List disablePadding sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {visibleMenuItems.map((item) => (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              sx={{
                height: 48,
                px: "14px",
                py: 0,
                borderRadius: "10px",
                color: textMuted,
                transition: "background-color .15s ease, color .15s ease",
                "& .MuiListItemIcon-root": {
                  minWidth: 34,
                  color: textMuted,
                  transition: "color .15s ease",
                },
                "& .MuiSvgIcon-root": { fontSize: 20 },
                "& .MuiListItemText-root": { m: 0 },
                "& .MuiListItemText-primary": {
                  fontSize: 15,
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                },
                "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.06)", color: "#FFFFFF" },
                "&:hover .MuiListItemIcon-root": { color: "#FFFFFF" },
                "&.active": {
                  backgroundColor: "#2563EB",
                  color: "#FFFFFF",
                  boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
                },
                "&.active:hover": { backgroundColor: "#1D4ED8" },
                "&.active .MuiListItemIcon-root": { color: "#FFFFFF" },
                "&.active .MuiListItemText-primary": { fontWeight: 700 },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          ))}
        </List>
      </Box>
    </Drawer>
  );
}
