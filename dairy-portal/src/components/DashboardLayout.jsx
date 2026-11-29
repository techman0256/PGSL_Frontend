import { useState } from "react";
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  ButtonBase,
  Snackbar,
  Alert,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import PersonIcon from "@mui/icons-material/Person";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import useAuth from "../context/useAuth";
import { getRoleLabel } from "../auth/roleAccess";
import { getErrorMessage } from "../utils/errorMessage";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [logoutError, setLogoutError] = useState("");

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    setLogoutError("");
    try {
      await logout();
      navigate("/");
    } catch (error) {
      setLogoutError(getErrorMessage(error, "Could not sign out. Please try again."));
    }
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#F3F5FA" }}>
      <Sidebar />

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: "rgba(255, 255, 255, 0.92)",
            backdropFilter: "saturate(180%) blur(10px)",
            color: "#1F2937",
            borderBottom: "1px solid #E5E7EB",
            boxShadow: "0 1px 2px rgba(16, 24, 40, 0.04)",
            zIndex: (theme) => theme.zIndex.drawer + 1,
          }}
        >
          <Toolbar sx={{ justifyContent: "space-between", minHeight: "86px !important", px: { xs: 2, md: 5 } }}>
            <Typography
              sx={{
                fontSize: { xs: "15px", md: "20px" },
                fontWeight: 700,
                color: "#0F1E3D",
                letterSpacing: "-0.01em",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                minWidth: 0,
              }}
            >
              Milk Processing Plant Management System
            </Typography>

            {/* Right Header: Profile / User Menu */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ButtonBase
                onClick={handleMenuOpen}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.25,
                  pl: 0.5,
                  pr: 1,
                  py: 0.5,
                  borderRadius: "999px",
                  transition: "background-color .15s ease",
                  "&:hover": { bgcolor: "#F1F5F9" },
                }}
              >
                <Avatar
                  sx={{
                    width: 40,
                    height: 40,
                    fontSize: "15px",
                    fontWeight: 700,
                    bgcolor: "#0F1E3D",
                    color: "#FFFFFF",
                  }}
                >
                  {user?.initials || "AD"}
                </Avatar>
                <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#0F1E3D", display: { xs: "none", sm: "block" } }}>
                  {user?.name || getRoleLabel(user?.role)}
                </Typography>
              </ButtonBase>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                slotProps={{
                  paper: {
                    elevation: 0,
                    sx: {
                      mt: 1,
                      minWidth: 190,
                      py: 0.5,
                      borderRadius: "10px",
                      border: "1px solid #E5E7EB",
                      boxShadow: "0 10px 30px rgba(16, 24, 40, 0.12)",
                    },
                  },
                }}
              >
                <MenuItem onClick={handleMenuClose} sx={{ fontSize: "14px", py: 1 }}>
                  <PersonIcon sx={{ fontSize: 18, mr: 1, color: "#6B7280" }} />
                  {user?.name || "Plant Admin"}
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ fontSize: "14px", py: 1, color: "#DC2626", "&:hover": { bgcolor: "#FEF2F2" } }}>
                  <LogoutIcon sx={{ fontSize: 18, mr: 1 }} />
                  Sign out
                </MenuItem>
              </Menu>
            </Box>
          </Toolbar>
        </AppBar>

        <Box sx={{ px: { xs: 2, md: 5 }, py: { xs: 2.5, md: 4.5 }, flexGrow: 1, minWidth: 0, bgcolor: "#F3F5FA" }}>
          {children}
        </Box>
      </Box>
      <Snackbar
        open={Boolean(logoutError)}
        autoHideDuration={5000}
        onClose={() => setLogoutError("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity="error" variant="filled" onClose={() => setLogoutError("")}>
          {logoutError}
        </Alert>
      </Snackbar>
    </Box>
  );
}
