import { Box, Typography, TextField, InputAdornment } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

export default function LockedField({
  label,
  value,
  placeholder = "Auto Generated",
  topSubtitle,
  bottomNote,
  fullWidth = true,
  size = "small",
}) {
  return (
    <Box sx={{ width: fullWidth ? "100%" : "auto" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 0.5 }}>
        <Typography
          sx={{
            fontSize: size === "small" ? "12px" : "14px",
            fontWeight: 600,
            color: size === "small" ? "#374151" : "#0F1E3D",
          }}
        >
          {label}
        </Typography>
        {topSubtitle && (
          <Typography sx={{ fontSize: "12px", color: "#6B7280" }}>
            {topSubtitle}
          </Typography>
        )}
      </Box>

      <TextField
        fullWidth
        size={size}
        value={value || ""}
        placeholder={placeholder}
        slotProps={{
          input: {
            readOnly: true,
            endAdornment: (
              <InputAdornment position="end">
                <LockOutlinedIcon sx={{ fontSize: 16, color: "#6B7280" }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            bgcolor: "#F1F5F9",
            borderRadius: "8px",
            color: "#4B5563",
            "& fieldset": {
              borderColor: "#CBD5E1",
              borderStyle: "dashed",
            },
            "&:hover fieldset": {
              borderColor: "#D1D5DB",
            },
            "&.Mui-focused fieldset": {
              borderColor: "#D1D5DB",
            },
          },
          "& .MuiInputBase-input": {
            fontSize: size === "small" ? "13px" : "15px",
            cursor: "not-allowed",
          },
        }}
      />

      {bottomNote && (
        <Typography sx={{ fontSize: size === "small" ? "12px" : "13px", color: "#6B7280", mt: 0.75 }}>
          {bottomNote}
        </Typography>
      )}
    </Box>
  );
}

