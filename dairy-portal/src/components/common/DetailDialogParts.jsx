import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Divider,
  Tooltip,
  TextField,
  InputAdornment,
  ButtonBase,
  CircularProgress,
  TableRow,
  TableCell,
  Menu,
  MenuItem,
  Popover,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import {
  BRAND,
  MILK_TYPE_COLORS,
  SHIFT_STYLES,
  TONES,
  optionSx,
} from "./uiTokens";
import { normalizeMilkType } from "../../utils/milkType";
import { getPlantDate } from "../../utils/dateTime";

const FILTER_HEIGHT = 36;

export function IconBadge({ icon, size = 40, tone = "blue" }) {
  const tones = {
    blue: { bg: "#DBEAFE", color: BRAND.main },
    red: { bg: "#FEE2E2", color: "#DC2626" },
    amber: { bg: "#FEF3C7", color: "#B45309" },
    green: { bg: "#DCFCE7", color: "#15803D" },
    indigo: { bg: "#E0E7FF", color: "#4338CA" },
  };
  const t = tones[tone] || tones.blue;
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: tone === "red" ? "50%" : "10px",
        bgcolor: t.bg,
        color: t.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        "& .MuiSvgIcon-root": { fontSize: size * 0.5 },
      }}
    >
      {icon}
    </Box>
  );
}

export function MilkTypeDot({ type, size = 8 }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        width: size,
        height: size,
        borderRadius: "50%",
        bgcolor: MILK_TYPE_COLORS[normalizeMilkType(type)] || "#94A3B8",
        flexShrink: 0,
      }}
    />
  );
}

export function ShiftPill({ shift }) {
  const s = SHIFT_STYLES[shift] || { bg: "#F1F5F9", color: "#475569" };
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 1,
        py: 0.25,
        borderRadius: "999px",
        bgcolor: s.bg,
        color: s.color,
        fontSize: "11.5px",
        fontWeight: 600,
        lineHeight: 1.6,
      }}
    >
      {shift || "-"}
    </Box>
  );
}

export function FieldLabel({ children }) {
  return (
    <Typography
      sx={{
        fontSize: "10.5px",
        fontWeight: 600,
        color: BRAND.muted,
        textTransform: "uppercase",
        letterSpacing: "0.06em",
        mb: 0.5,
      }}
    >
      {children}
    </Typography>
  );
}

export function StatTile({ label, value, highlight = false }) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        p: 1.5,
        borderRadius: "10px",
        bgcolor: highlight ? "#F0F9FF" : "#F8FAFC",
      }}
    >
      <FieldLabel>{label}</FieldLabel>
      <Typography
        component="div"
        sx={{
          fontSize: "18px",
          fontWeight: 700,
          color: highlight ? "#075985" : BRAND.ink,
          lineHeight: 1.2,
          display: "flex",
          alignItems: "center",
          gap: 1,
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

/** Bordered grid of label/value cells. `items` = [{ label, value }] */
export function InfoGrid({ items, columns = 2 }) {
  // Cells sit on a border-coloured background with a 1px gap, which draws the dividers.
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: `repeat(${columns}, minmax(0, 1fr))` },
        gap: "1px",
        bgcolor: BRAND.border,
        border: `1px solid ${BRAND.border}`,
        borderRadius: "10px",
        overflow: "hidden",
        "& > *": { bgcolor: "#FFFFFF" },
      }}
    >
      {items.map((item) => (
        <Box key={item.label} sx={{ p: 1.5, minWidth: 0 }}>
          <FieldLabel>{item.label}</FieldLabel>
          <Typography
            component="div"
            sx={{ fontSize: "13px", fontWeight: 600, color: BRAND.ink, wordBreak: "break-word" }}
          >
            {item.value}
          </Typography>
        </Box>
      ))}
      {Array.from({ length: (columns - (items.length % columns)) % columns }).map((_, i) => (
        <Box key={`filler-${i}`} sx={{ display: { xs: "none", sm: "block" } }} />
      ))}
    </Box>
  );
}

export function DetailDialogShell({ open, onClose, title, icon, children }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, py: 2 }}>
        <IconBadge icon={icon} size={36} />
        <Typography sx={{ flex: 1, fontSize: "16px", fontWeight: 700, color: BRAND.ink }}>
          {title}
        </Typography>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          size="small"
          sx={{ border: `1px solid ${BRAND.border}`, color: BRAND.ink }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
      <Divider />
      <DialogContent sx={{ px: 3, py: 2.5, display: "flex", flexDirection: "column", gap: 1.5 }}>
        {children}
      </DialogContent>
      <Divider />
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{ px: 3, fontSize: "13px", borderRadius: "8px" }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/* ---------- Shared table pieces ---------- */

export function RowActions({ onView, onDelete }) {
  return (
    <Box sx={{ display: "inline-flex", gap: 0.75 }}>
      <Tooltip title="View details">
        <IconButton
          size="small"
          onClick={onView}
          sx={{
            width: 30,
            height: 30,
            bgcolor: "#F1F5F9",
            color: "#334155",
            "&:hover": { bgcolor: "#E2E8F0", color: BRAND.main },
          }}
        >
          <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
        </IconButton>
      </Tooltip>
      {onDelete && (
        <Tooltip title="Delete">
          <IconButton
            size="small"
            onClick={onDelete}
            sx={{
              width: 30,
              height: 30,
              bgcolor: "#FEF2F2",
              color: "#DC2626",
              "&:hover": { bgcolor: "#FEE2E2" },
            }}
          >
            <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search batch ID" }) {
  return (
    <TextField
      size="small"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon sx={{ fontSize: 17, color: BRAND.muted }} />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton size="small" aria-label="Clear search" onClick={() => onChange("")} sx={{ p: 0.25 }}>
                <CloseRoundedIcon sx={{ fontSize: 15, color: BRAND.muted }} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      sx={{
        width: { xs: "100%", sm: 240 },
        "& .MuiOutlinedInput-root": { borderRadius: "8px", fontSize: "13px", height: FILTER_HEIGHT },
      }}
    />
  );
}

/* ---------- Table filter toolbar ---------- */


const filterButtonSx = (active) => ({
  height: FILTER_HEIGHT,
  px: 1.5,
  gap: 0.75,
  borderRadius: "8px",
  border: `1px solid ${active ? "#93C5FD" : "#D7DCE0"}`,
  bgcolor: active ? BRAND.soft : "#FFFFFF",
  color: active ? BRAND.dark : "#334155",
  fontSize: "13px",
  fontWeight: 500,
  whiteSpace: "nowrap",
  transition: "border-color .15s ease, background-color .15s ease",
  "&:hover": { borderColor: active ? BRAND.main : "#94A3B8" },
  "& .filter-label": { color: active ? BRAND.main : BRAND.muted },
  "& .filter-value": { fontWeight: 600 },
  "& .filter-caret": { fontSize: 18, color: active ? BRAND.main : BRAND.muted, ml: -0.25 },
});

/**
 * Row of table filters under a TableHeader. Renders a "Clear filters" button
 * (with the active-filter count) whenever `activeCount` > 0.
 */
export function FilterToolbar({ children, activeCount = 0, onClear }) {
  return (
    <Box sx={{ px: 3, pb: 2, display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
      {children}
      {activeCount > 0 && onClear && (
        <Button
          onClick={onClear}
          startIcon={<FilterAltOffOutlinedIcon sx={{ fontSize: "17px !important" }} />}
          sx={{
            height: FILTER_HEIGHT,
            px: 1.25,
            fontSize: "13px",
            fontWeight: 600,
            color: "#DC2626",
            borderRadius: "8px",
            "&:hover": { bgcolor: "#FEF2F2" },
          }}
        >
          Clear filters ({activeCount})
        </Button>
      )}
    </Box>
  );
}

/**
 * Dropdown filter. `value` "" means "all". `options` = strings or { value, label }.
 * `renderIcon(value)` optionally adds a leading icon (e.g. a milk-type dot) to each option.
 */
export function FilterSelect({ label, allLabel = "All", options, value, onChange, renderIcon }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const items = options.map((o) => (typeof o === "object" ? o : { value: o, label: o }));
  const current = items.find((o) => o.value === value);
  const active = Boolean(value);

  const choose = (next) => {
    onChange(next);
    setAnchorEl(null);
  };

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-haspopup="listbox"
        aria-expanded={Boolean(anchorEl)}
        sx={filterButtonSx(active)}
      >
        <span className="filter-label">{label}:</span>
        {active && renderIcon?.(value)}
        <span className="filter-value">{current?.label ?? allLabel}</span>
        <KeyboardArrowDownRoundedIcon className="filter-caret" />
      </ButtonBase>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        slotProps={{ paper: { sx: { mt: 0.5, minWidth: 190 } } }}
      >
        {[{ value: "", label: allLabel }, ...items].map((item) => {
          const selected = item.value === value;
          return (
            <MenuItem
              key={item.value || "__all"}
              selected={selected}
              onClick={() => choose(item.value)}
              sx={{ fontSize: "13px", gap: 1, fontWeight: selected ? 600 : 400 }}
            >
              {item.value && renderIcon?.(item.value)}
              <Box component="span" sx={{ flex: 1 }}>{item.label}</Box>
              {selected && <CheckRoundedIcon sx={{ fontSize: 16, color: BRAND.main }} />}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}

/** Date filter button with a calendar popover. `value` / `onChange` use "YYYY-MM-DD" or "". */
export function DateFilter({ value, onChange, label = "Date" }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const active = Boolean(value);

  const choose = (next) => {
    onChange(next);
    setAnchorEl(null);
  };

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-haspopup="dialog"
        sx={filterButtonSx(active)}
      >
        <CalendarTodayOutlinedIcon sx={{ fontSize: 15 }} className="filter-label" />
        <span className="filter-label">{label}:</span>
        <span className="filter-value">{active ? dayjs(value).format("DD MMM YYYY") : "Any"}</span>
        <KeyboardArrowDownRoundedIcon className="filter-caret" />
      </ButtonBase>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{ paper: { sx: { mt: 0.5, borderRadius: "12px", border: `1px solid ${BRAND.border}` } } }}
      >
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DateCalendar
            value={active ? dayjs(value) : null}
            onChange={(next) => next?.isValid() && choose(next.format("YYYY-MM-DD"))}
            disableFuture
            sx={{
              "& .MuiPickersDay-root.Mui-selected": {
                bgcolor: `${BRAND.main} !important`,
                "&:hover": { bgcolor: `${BRAND.dark} !important` },
              },
              "& .MuiPickersDay-root:not(.Mui-selected):hover": { bgcolor: BRAND.soft },
            }}
          />
        </LocalizationProvider>
        <Divider />
        <Box sx={{ display: "flex", justifyContent: "space-between", px: 1.5, py: 1 }}>
          <Button
            size="small"
            onClick={() => choose("")}
            disabled={!active}
            sx={{ fontSize: "12px", color: BRAND.muted }}
          >
            Any date
          </Button>
          <Button
            size="small"
            onClick={() => choose(getPlantDate())}
            sx={{ fontSize: "12px", color: BRAND.main, "&:hover": { bgcolor: BRAND.soft } }}
          >
            Today
          </Button>
        </Box>
      </Popover>
    </>
  );
}

/* ---------- Shared page / card pieces ---------- */

export function PageHeader({ title, subtitle }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography
        variant="h5"
        sx={{ fontWeight: 700, color: BRAND.ink, mb: 0.5, fontSize: "26px", letterSpacing: "-0.02em" }}
      >
        {title}
      </Typography>
      {subtitle && <Typography sx={{ fontSize: "13px", color: "#6B7280" }}>{subtitle}</Typography>}
    </Box>
  );
}

/** Icon badge + title row at the top of a form card. `aside` renders on the right. */
export function CardHeader({ icon, title, subtitle, aside }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}>
      <IconBadge icon={icon} size={34} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: "17px", fontWeight: 700, color: BRAND.ink, lineHeight: 1.3 }}>
          {title}
        </Typography>
        {subtitle && <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>{subtitle}</Typography>}
      </Box>
      {aside}
    </Box>
  );
}

/** Title + subtitle on the left, filters / search / buttons (children) on the right. */
export function TableHeader({ title, subtitle, children }) {
  return (
    <Box
      sx={{
        px: 3,
        py: 2,
        display: "flex",
        flexWrap: "wrap",
        gap: 2,
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Box>
        <Typography sx={{ fontSize: "16px", fontWeight: 700, color: BRAND.ink, lineHeight: 1.3 }}>
          {title}
        </Typography>
        {subtitle && <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>{subtitle}</Typography>}
      </Box>
      {children && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>{children}</Box>
      )}
    </Box>
  );
}

/** Loading spinner or empty message spanning the whole table; renders nothing otherwise. */
export function TableStateRow({ colSpan, loading, empty, message }) {
  if (loading) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
          <CircularProgress size={24} />
        </TableCell>
      </TableRow>
    );
  }
  if (empty) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} align="center" sx={{ py: 5, color: BRAND.muted, fontSize: "13px" }}>
          {message}
        </TableCell>
      </TableRow>
    );
  }
  return null;
}

/** Grid of selectable tiles. `options` = strings or { value, label, icon }. */
export function OptionTiles({ options, value, onChange, columns }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: `repeat(${columns || options.length}, minmax(0, 1fr))`,
        gap: 1,
      }}
    >
      {options.map((option) => {
        const optionValue = typeof option === "object" ? option.value : option;
        const optionLabel = typeof option === "object" ? option.label ?? option.value : option;
        return (
          <ButtonBase
            key={optionValue}
            onClick={() => onChange(optionValue)}
            aria-pressed={value === optionValue}
            sx={optionSx(value === optionValue)}
          >
            {typeof option === "object" && option.icon}
            {optionLabel}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function StatusPill({ label, tone = "slate" }) {
  const t = TONES[tone] || TONES.slate;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 1.25,
        py: 0.25,
        borderRadius: "999px",
        bgcolor: t.bg,
        color: t.color,
        fontSize: "12px",
        fontWeight: 600,
        lineHeight: 1.6,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Box>
  );
}

export function UnitAdornment({ unit }) {
  return (
    <InputAdornment position="end">
      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: BRAND.muted }}>{unit}</Typography>
    </InputAdornment>
  );
}

/** Blue info strip used inside forms. */
export function InfoNote({ children, sx }) {
  return (
    <Box
      sx={{
        width: "100%",
        minHeight: 40,
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1.5,
        py: 0.75,
        borderRadius: "8px",
        bgcolor: BRAND.soft,
        color: "#1E3A8A",
        ...sx,
      }}
    >
      <InfoOutlinedIcon sx={{ fontSize: 18, color: BRAND.main, flexShrink: 0 }} />
      <Typography sx={{ fontSize: "12px" }}>{children}</Typography>
    </Box>
  );
}

/** Divider row at the bottom of a form: optional info note on the left, actions on the right. */
export function FormFooter({ note, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 2,
        justifyContent: note ? "space-between" : "flex-end",
        alignItems: "center",
        mt: 3,
        pt: 2,
        borderTop: "1px solid #EEF0F2",
      }}
    >
      {note && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "#475569", flex: "1 1 280px" }}>
          <InfoOutlinedIcon sx={{ fontSize: 18, color: BRAND.main, flexShrink: 0 }} />
          <Typography sx={{ fontSize: "12px" }}>{note}</Typography>
        </Box>
      )}
      {children}
    </Box>
  );
}

export function SubmitButton({ pending, children, ...props }) {
  return (
    <Button
      type="submit"
      variant="contained"
      disabled={pending}
      startIcon={pending ? <CircularProgress size={18} color="inherit" /> : <CheckRoundedIcon />}
      sx={{ fontSize: "13px", px: 3, py: 1, borderRadius: "8px" }}
      {...props}
    >
      {children}
    </Button>
  );
}

/** Bordered box for free text (remarks) inside a details dialog. */
export function NoteBox({ label = "Remarks", children }) {
  return (
    <Box sx={{ p: 1.75, border: `1px solid ${BRAND.border}`, borderRadius: "10px" }}>
      <FieldLabel>{label}</FieldLabel>
      <Typography component="div" sx={{ fontSize: "13px", color: BRAND.ink }}>
        {children}
      </Typography>
    </Box>
  );
}

export function LoadMore({ remaining, onClick, label }) {
  if (remaining <= 0) return null;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, py: 2 }}>
      <Button
        onClick={onClick}
        startIcon={<KeyboardArrowDownRoundedIcon />}
        sx={{
          px: 2.5,
          py: 0.6,
          fontSize: "13px",
          bgcolor: BRAND.soft,
          color: BRAND.main,
          border: "1px solid #BFDBFE",
          borderRadius: "8px",
          "&:hover": { bgcolor: "#DBEAFE" },
        }}
      >
        {label}
      </Button>
      <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>{remaining} more to show</Typography>
    </Box>
  );
}
