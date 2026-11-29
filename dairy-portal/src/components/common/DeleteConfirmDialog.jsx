import { Dialog, Box, Typography, Button, CircularProgress } from "@mui/material";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

/**
 * `details` (optional): [{ label, value }] rows summarising the record being deleted.
 */
export default function DeleteConfirmDialog({
  open,
  title = "Confirm Deletion",
  message = "Are you sure you want to delete this record? This action cannot be undone.",
  details,
  onClose,
  onConfirm,
  loading = false,
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { maxWidth: 460, borderRadius: "14px" } } }}
    >
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              bgcolor: "#FEE2E2",
              color: "#DC2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <DeleteOutlineOutlinedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: "16px", fontWeight: 700, color: "#0F1E3D", mb: 0.25 }}>
              {title}
            </Typography>
            <Typography sx={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
              {message}
            </Typography>
          </Box>
        </Box>

        {details?.length > 0 && (
          <Box
            sx={{
              mt: 2,
              border: "1px solid #E5E7EB",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            {details.map((row, i) => (
              <Box
                key={row.label}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  px: 1.5,
                  py: 0.9,
                  borderTop: i === 0 ? "none" : "1px solid #EEF0F2",
                }}
              >
                <Typography sx={{ fontSize: "13px", color: "#64748B" }}>{row.label}</Typography>
                <Typography
                  component="div"
                  sx={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#0F1E3D",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    textAlign: "right",
                  }}
                >
                  {row.value}
                </Typography>
              </Box>
            ))}
          </Box>
        )}

        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 2.5 }}>
          <Button
            onClick={onClose}
            disabled={loading}
            variant="outlined"
            sx={{
              color: "#0F1E3D",
              fontSize: "13px",
              px: 2.5,
              borderRadius: "8px",
              "&:hover": { borderColor: "#94A3B8", bgcolor: "#F8FAFC" },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={loading}
            variant="contained"
            color="error"
            startIcon={
              loading ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlineOutlinedIcon />
            }
            sx={{
              fontSize: "13px",
              px: 2.5,
              borderRadius: "8px",
              bgcolor: "#DC2626",
              "&:hover": { bgcolor: "#B91C1C" },
            }}
          >
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </Box>
      </Box>
    </Dialog>
  );
}
