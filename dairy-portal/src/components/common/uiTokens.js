// Shared colour tokens and table cell styles for the operational pages.

export const BRAND = {
  main: "#2563EB",
  dark: "#1D4ED8",
  soft: "#EFF6FF",
  ink: "#0F1E3D",
  muted: "#64748B",
  border: "#E5E7EB",
};

export const MILK_TYPE_COLORS = {
  Cow: "#2563EB",
  Buffalo: "#0D9488",
  Goat: "#F59E0B",
  Sahiwal: "#8B5CF6",
};

export const SHIFT_STYLES = {
  Morning: { bg: "#FEF3C7", color: "#92400E" },
  Evening: { bg: "#E0E7FF", color: "#3730A3" },
};

// Background / text pairs for small status pills.
export const TONES = {
  blue: { bg: "#DBEAFE", color: "#1E40AF" },
  sky: { bg: "#E0F2FE", color: "#075985" },
  green: { bg: "#DCFCE7", color: "#166534" },
  amber: { bg: "#FEF3C7", color: "#92400E" },
  red: { bg: "#FEE2E2", color: "#991B1B" },
  indigo: { bg: "#E0E7FF", color: "#3730A3" },
  slate: { bg: "#F1F5F9", color: "#475569" },
};

export const labelSx = { fontSize: "12px", fontWeight: 600, color: "#374151", mb: 0.5 };

// Selectable tile used for small fixed choices (milk type, shift, silo, channel...).
export const optionSx = (selected) => ({
  flex: 1,
  height: 40,
  gap: 0.75,
  px: 1,
  borderRadius: "8px",
  border: selected ? `2px solid ${BRAND.main}` : "1px solid #D7DCE0",
  bgcolor: selected ? BRAND.soft : "#FFFFFF",
  color: BRAND.ink,
  fontSize: "13px",
  fontWeight: 600,
  transition: "all .15s ease",
  "&:hover": { borderColor: selected ? BRAND.main : "#94A3B8" },
});

export const headCellSx = {
  fontSize: "12px",
  fontWeight: 600,
  color: BRAND.muted,
  py: 1.5,
  bgcolor: "#F8FAFC",
  borderBottom: "none",
};

export const bodyCellSx = {
  fontSize: "13px",
  color: BRAND.ink,
  py: 1,
  borderBottomColor: "#EEF0F2",
};
