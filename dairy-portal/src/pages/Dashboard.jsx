import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import LocalDrinkOutlinedIcon from "@mui/icons-material/LocalDrinkOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import SearchIcon from "@mui/icons-material/Search";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import FormDatePicker from "../components/common/FormDatePicker";
import useAuth from "../context/useAuth";
import { canAccessModule } from "../auth/roleAccess";
import { getDashboardSummary } from "../services/dashboardService";
import { getErrorMessage } from "../utils/errorMessage";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const formatDate = (value) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));

const num = (value) => Number(value) || 0;

const formatNumber = (value) =>
  num(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const formatQuantity = (value, unit) =>
  `${formatNumber(value)} ${unit || ""}`.trim();

const plural = (count, word) => `${word}${count === 1 ? "" : "s"}`;

// "320 Kg" — or "320 Kg + 40 L" when a list mixes units.
const totalsByUnit = (items) => {
  const totals = new Map();
  items.forEach((item) => {
    const unit = item.unit || "";
    totals.set(unit, (totals.get(unit) || 0) + num(item.quantity));
  });
  if (totals.size === 0) return "";
  return [...totals.entries()]
    .map(([unit, total]) => formatQuantity(total, unit))
    .join(" + ");
};

const sameName = (a, b) =>
  String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

const stockStatus = (item) => {
  if (num(item.quantity) <= 0) return "out";
  if (item.low) return "low";
  return "in";
};

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/* ------------------------------------------------------------------ */

const ink = "#0F1E3D";
const muted = "#64748B";
const border = "#E2E8F0";

const accents = {
  blue: { main: "#2563EB", soft: "#DBEAFE" },
  teal: { main: "#0D9488", bar: "#14A39A", soft: "#CCFBF1" },
  purple: { main: "#7C3AED", bar: "#8B5CF6", soft: "#EDE9FE" },
  amber: { main: "#B45309", soft: "#FEF3C7" },
};

const milkPalette = ["#2563EB", "#14A39A", "#F59E0B", "#8B5CF6", "#EC4899", "#64748B"];

const statusStyles = {
  in: { label: "In stock", color: "#15803D", bg: "#DCFCE7", bar: "#22A06B" },
  low: { label: "Low", color: "#92400E", bg: "#FEF3C7", bar: "#F59E0B" },
  out: { label: "Out of stock", color: "#DC2626", bg: "#FEE2E2", bar: "#E2E8F0" },
};

const cardSx = {
  p: 3,
  border: `1px solid ${border}`,
  borderRadius: "16px",
  boxShadow: "0 1px 3px rgba(15, 30, 61, 0.06)",
  bgcolor: "#FFFFFF",
  height: "100%",
  boxSizing: "border-box",
};

const cardTitleSx = {
  fontSize: "16px",
  fontWeight: 700,
  color: ink,
  lineHeight: 1.3,
  letterSpacing: "-0.01em",
};

const sectionTitleSx = {
  fontSize: "20px",
  fontWeight: 800,
  color: ink,
  letterSpacing: "-0.02em",
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function StatusChip({ status, size = "small" }) {
  const style = statusStyles[status];
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: size === "small" ? 1.25 : 1.5,
        py: size === "small" ? 0.4 : 0.5,
        borderRadius: "999px",
        bgcolor: style.bg,
        color: style.color,
        fontSize: size === "small" ? "12px" : "12.5px",
        fontWeight: 700,
        whiteSpace: "nowrap",
        lineHeight: 1.3,
      }}
    >
      {style.label}
    </Box>
  );
}

function Bar({ value, max, color, track = "#E2E8F0", height = 8 }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (num(value) / max) * 100)) : 0;
  return (
    <Box sx={{ height, borderRadius: height, bgcolor: track, overflow: "hidden" }}>
      <Box
        sx={{
          width: `${pct}%`,
          height: "100%",
          borderRadius: height,
          bgcolor: color,
          transition: "width .3s ease",
        }}
      />
    </Box>
  );
}

function IconTile({ icon: Icon, accent, size = 48 }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: "12px",
        bgcolor: accent.soft,
        color: accent.main,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon sx={{ fontSize: size * 0.5 }} />
    </Box>
  );
}

function EmptyText({ children }) {
  return (
    <Typography sx={{ fontSize: "13px", color: muted, py: 3, textAlign: "center" }}>
      {children}
    </Typography>
  );
}

/* ------------------------------------------------------------------ */
/* KPI cards                                                           */
/* ------------------------------------------------------------------ */

function KpiCard({ title, value, unit, note, icon, accent, valueColor = ink, action }) {
  return (
    <Paper elevation={0} sx={{ ...cardSx, display: "flex", flexDirection: "column" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Typography
          sx={{ fontSize: "14px", fontWeight: 500, color: "#475569", lineHeight: 1.3, pt: 0.5, maxWidth: 140 }}
        >
          {title}
        </Typography>
        <IconTile icon={icon} accent={accent} />
      </Stack>
      <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mt: 1.5, mb: 1.5 }}>
        <Typography
          sx={{ fontSize: "32px", fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", color: valueColor }}
        >
          {value}
        </Typography>
        <Typography sx={{ fontSize: "20px", fontWeight: 700, color: valueColor === ink ? "#475569" : valueColor }}>
          {unit}
        </Typography>
      </Stack>
      <Box sx={{ mt: "auto" }}>
        {action || (
          <Typography sx={{ fontSize: "13px", color: "#475569" }}>{note}</Typography>
        )}
      </Box>
    </Paper>
  );
}

/* ------------------------------------------------------------------ */
/* Milk by type (donut)                                                */
/* ------------------------------------------------------------------ */

function Donut({ items, total, hovered, onHover }) {
  const size = 200;
  const stroke = 34;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = items.length > 1 ? 2.5 : 0;

  const arcs = items.reduce((list, item) => {
    const start = list.length ? list[list.length - 1].start + list[list.length - 1].length : 0;
    const length = total > 0 ? (num(item.quantity) / total) * circumference : 0;
    return [...list, { item, start, length }];
  }, []);

  return (
    <Box sx={{ position: "relative", width: size, height: size, mx: "auto" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Milk received by type">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {arcs.map(({ item, start, length }) => {
            const visible = Math.max(0, length - gap);
            const dimmed = hovered && hovered !== item.name;
            return (
              <circle
                key={item.name}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={hovered === item.name ? stroke + 6 : stroke}
                strokeDasharray={`${visible} ${circumference - visible}`}
                strokeDashoffset={-start}
                style={{ transition: "opacity .15s ease, stroke-width .15s ease", opacity: dimmed ? 0.3 : 1 }}
                onMouseEnter={() => onHover(item.name)}
                onMouseLeave={() => onHover(null)}
              >
                <title>{`${item.name}: ${formatQuantity(item.quantity, "L")}`}</title>
              </circle>
            );
          })}
        </g>
      </svg>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <Typography sx={{ fontSize: "13px", color: "#334155" }}>Total received</Typography>
        <Typography sx={{ fontSize: "22px", fontWeight: 800, color: ink, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
          {formatQuantity(total, "L")}
        </Typography>
        <Typography sx={{ fontSize: "13px", color: muted }}>
          {items.length} {plural(items.length, "milk type")}
        </Typography>
      </Box>
    </Box>
  );
}

function MilkByType({ items, total, onSelect }) {
  const [hovered, setHovered] = useState(null);
  const safeTotal = total || items.reduce((sum, item) => sum + num(item.quantity), 0);

  return (
    <Paper elevation={0} sx={cardSx}>
      <Typography sx={{ ...cardTitleSx, mb: 3 }}>Milk received by type</Typography>
      {items.length === 0 ? (
        <EmptyText>No milk received on this date.</EmptyText>
      ) : (
        <>
          <Donut items={items} total={safeTotal} hovered={hovered} onHover={setHovered} />
          <Stack spacing={1} sx={{ mt: 4 }}>
            {items.map((item) => {
              const pct = safeTotal > 0 ? Math.round((num(item.quantity) / safeTotal) * 100) : 0;
              return (
                <ButtonBase
                  key={item.name}
                  onClick={() => onSelect(item)}
                  onMouseEnter={() => setHovered(item.name)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(item.name)}
                  onBlur={() => setHovered(null)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 1.5,
                    py: 1.1,
                    border: `1px solid ${hovered === item.name ? "#BFDBFE" : border}`,
                    bgcolor: hovered === item.name ? "#F8FAFF" : "#FFFFFF",
                    borderRadius: "10px",
                    textAlign: "left",
                    transition: "background-color .15s ease, border-color .15s ease",
                  }}
                >
                  <Box sx={{ width: 13, height: 13, borderRadius: "3px", bgcolor: item.color, flexShrink: 0 }} />
                  <Typography sx={{ flex: 1, fontSize: "14px", fontWeight: 500, color: ink, minWidth: 0 }} noWrap>
                    {item.name}
                  </Typography>
                  <Typography sx={{ fontSize: "14px", fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>
                    {formatQuantity(item.quantity, "L")}
                  </Typography>
                  <Typography sx={{ width: 40, textAlign: "right", fontSize: "14px", color: muted }}>
                    {pct}%
                  </Typography>
                </ButtonBase>
              );
            })}
          </Stack>
        </>
      )}
    </Paper>
  );
}

/* ------------------------------------------------------------------ */
/* Products processed / dispatched                                     */
/* ------------------------------------------------------------------ */

function ProductActivity({ title, items, accent, emptyText, onSelect }) {
  const maxByUnit = useMemo(() => {
    const max = new Map();
    items.forEach((item) => {
      max.set(item.unit, Math.max(max.get(item.unit) || 0, num(item.quantity)));
    });
    return max;
  }, [items]);
  const total = totalsByUnit(items);

  return (
    <Paper elevation={0} sx={cardSx}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 2 }}>
        <Typography sx={cardTitleSx}>{title}</Typography>
        {total && (
          <Typography sx={{ fontSize: "13px", fontWeight: 700, color: accent.main, textAlign: "right", maxWidth: 90, pt: 0.25 }}>
            {total}
          </Typography>
        )}
      </Stack>
      {items.length === 0 ? (
        <EmptyText>{emptyText}</EmptyText>
      ) : (
        <Stack spacing={1.5}>
          {items.map((item, index) => (
            <ButtonBase
              key={`${item.name}-${item.unit}-${index}`}
              onClick={() => onSelect(item)}
              sx={{
                display: "block",
                width: "100%",
                textAlign: "left",
                px: 1.5,
                pt: 1.4,
                pb: 1.5,
                border: `1px solid ${border}`,
                borderRadius: "10px",
                transition: "border-color .15s ease, background-color .15s ease",
                "&:hover, &.Mui-focusVisible": { borderColor: accent.bar, bgcolor: "#FAFBFF" },
              }}
            >
              <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mb: 1 }}>
                <Typography sx={{ fontSize: "14px", fontWeight: 500, color: ink, minWidth: 0 }} noWrap>
                  {item.name}
                </Typography>
                <Typography sx={{ fontSize: "14px", fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>
                  {formatQuantity(item.quantity, item.unit)}
                </Typography>
              </Stack>
              <Bar value={item.quantity} max={maxByUnit.get(item.unit)} color={accent.bar} />
            </ButtonBase>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

/* ------------------------------------------------------------------ */
/* Current inventory                                                   */
/* ------------------------------------------------------------------ */

const SORTS = {
  "qty-desc": { label: "Quantity (high → low)", fn: (a, b) => num(b.quantity) - num(a.quantity) },
  "qty-asc": { label: "Quantity (low → high)", fn: (a, b) => num(a.quantity) - num(b.quantity) },
  "name-asc": { label: "Name (A → Z)", fn: (a, b) => a.name.localeCompare(b.name) },
  "name-desc": { label: "Name (Z → A)", fn: (a, b) => b.name.localeCompare(a.name) },
};

function TabSwitch({ value, onChange, options }) {
  return (
    <Box
      role="tablist"
      sx={{ display: "inline-flex", alignItems: "center", height: 40, boxSizing: "border-box", p: "4px", bgcolor: "#EEF2F7", borderRadius: "10px", gap: 0.5 }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <ButtonBase
            key={option.value}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            sx={{
              px: 2,
              height: 32,
              borderRadius: "7px",
              fontSize: "13px",
              fontWeight: 600,
              color: selected ? "#2563EB" : "#475569",
              bgcolor: selected ? "#FFFFFF" : "transparent",
              boxShadow: selected ? "0 1px 3px rgba(15, 30, 61, 0.1)" : "none",
              transition: "all .15s ease",
              "&:hover": { color: selected ? "#2563EB" : ink },
            }}
          >
            {option.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function FilterChip({ label, selected, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      sx={{
        px: 2,
        height: 38,
        borderRadius: "999px",
        fontSize: "13px",
        fontWeight: 600,
        border: `1px solid ${selected ? ink : "#CBD5E1"}`,
        bgcolor: selected ? ink : "#FFFFFF",
        color: selected ? "#FFFFFF" : "#334155",
        transition: "all .15s ease",
        "&:hover": { borderColor: ink },
      }}
    >
      {label}
    </ButtonBase>
  );
}

function InventoryPanel({ finished, materials, onSelect }) {
  const [tab, setTab] = useState("finished");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("qty-desc");

  const source = tab === "finished" ? finished : materials;

  const searched = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? source.filter((item) => item.name.toLowerCase().includes(term)) : source;
  }, [source, search]);

  const counts = useMemo(() => {
    const attention = searched.filter((item) => stockStatus(item) !== "in").length;
    return { all: searched.length, in: searched.length - attention, attention };
  }, [searched]);

  const rows = useMemo(() => {
    const filtered = searched.filter((item) => {
      if (status === "in") return stockStatus(item) === "in";
      if (status === "attention") return stockStatus(item) !== "in";
      return true;
    });
    return [...filtered].sort(SORTS[sort].fn);
  }, [searched, status, sort]);

  const maxQuantity = Math.max(0, ...source.map((item) => num(item.quantity)));
  const hasFilters = Boolean(search.trim()) || status !== "all";

  const resetFilters = () => {
    setSearch("");
    setStatus("all");
  };

  const headCellSx = {
    fontSize: "12px",
    fontWeight: 700,
    color: muted,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    bgcolor: "transparent",
    borderBottom: "none",
    py: 1.25,
  };

  return (
    <Paper elevation={0} sx={cardSx}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        spacing={2}
      >
        <Box>
          <TabSwitch
            value={tab}
            onChange={setTab}
            options={[
              { value: "finished", label: "Finished products" },
              { value: "raw", label: "Raw materials" },
            ]}
          />
        </Box>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} alignItems={{ xs: "stretch", sm: "center" }}>
          <TextField
            size="small"
            placeholder="Search items"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 20, color: muted }} />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Clear search" onClick={() => setSearch("")}>
                      <CloseIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
              htmlInput: { "aria-label": "Search inventory items" },
            }}
            sx={{
              width: { xs: "100%", sm: 230 },
              "& .MuiOutlinedInput-root": { height: 40, borderRadius: "8px", fontSize: "13px" },
            }}
          />
          <Select
              size="small"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              inputProps={{ "aria-label": "Sort inventory" }}
              renderValue={(value) => (
                <Box component="span" sx={{ display: "inline-flex", gap: 0.75 }}>
                  <Box component="span" sx={{ color: muted }}>Sort:</Box>
                  <Box component="span" sx={{ fontWeight: 600, color: ink }}>{SORTS[value].label}</Box>
                </Box>
              )}
              sx={{ height: 40, borderRadius: "8px", fontSize: "13px", minWidth: { xs: "100%", sm: 240 } }}
            >
              {Object.entries(SORTS).map(([key, option]) => (
                <MenuItem key={key} value={key} sx={{ fontSize: "13px" }}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2.5, mb: 1.5 }}>
        <FilterChip label={`All (${counts.all})`} selected={status === "all"} onClick={() => setStatus("all")} />
        <FilterChip label={`In stock (${counts.in})`} selected={status === "in"} onClick={() => setStatus("in")} />
        <FilterChip
          label={`Low & out of stock (${counts.attention})`}
          selected={status === "attention"}
          onClick={() => setStatus("attention")}
        />
      </Stack>

      {rows.length === 0 ? (
        <Box sx={{ py: 5, textAlign: "center" }}>
          <Typography sx={{ fontSize: "14px", color: muted, mb: hasFilters ? 1.5 : 0 }}>
            {source.length === 0
              ? `No ${tab === "finished" ? "finished products" : "raw materials"} in inventory.`
              : search.trim()
                ? `No items match "${search.trim()}"${status !== "all" ? " with this filter" : ""}.`
                : "No items match this filter."}
          </Typography>
          {hasFilters && source.length > 0 && (
            <Button variant="outlined" size="small" onClick={resetFilters}>
              Clear search & filters
            </Button>
          )}
        </Box>
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 520 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headCellSx, width: "32%" }}>Item</TableCell>
                <TableCell sx={{ ...headCellSx, textTransform: "none", display: { xs: "none", sm: "table-cell" } }}>
                  <Box component="span" sx={{ textTransform: "uppercase" }}>Stock</Box> (vs. largest item)
                </TableCell>
                <TableCell align="right" sx={headCellSx}>Quantity</TableCell>
                <TableCell align="right" sx={headCellSx}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((item, index) => {
                const itemStatus = stockStatus(item);
                return (
                  <TableRow
                    key={`${item.name}-${item.unit}-${index}`}
                    hover
                    tabIndex={0}
                    onClick={() => onSelect(item, tab)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelect(item, tab);
                      }
                    }}
                    sx={{
                      cursor: "pointer",
                      "& td": { borderBottom: "1px solid #EEF2F6", py: 1.4 },
                      "&:last-of-type td": { borderBottom: "none" },
                      "&:focus-visible": { outline: "2px solid #93C5FD", outlineOffset: -2 },
                    }}
                  >
                    <TableCell sx={{ fontSize: "14px", fontWeight: 500, color: ink }}>{item.name}</TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, pr: 6 }}>
                      <Bar value={item.quantity} max={maxQuantity} color={statusStyles[itemStatus].bar} />
                    </TableCell>
                    <TableCell align="right" sx={{ fontSize: "14px", fontWeight: 700, color: ink, whiteSpace: "nowrap" }}>
                      {formatQuantity(item.quantity, item.unit)}
                    </TableCell>
                    <TableCell align="right">
                      <StatusChip status={itemStatus} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}
    </Paper>
  );
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */

function DialogShell({ open, onClose, icon, accent, title, subtitle, children, actions }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: { sx: { borderRadius: "20px", maxWidth: 620 } },
        backdrop: { sx: { bgcolor: "rgba(15, 30, 61, 0.45)" } },
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        sx={{ px: 3.5, py: 3, borderBottom: "1px solid #EEF2F6" }}
      >
        <IconTile icon={icon} accent={accent} size={52} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: "20px", fontWeight: 800, color: ink, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            {title}
          </Typography>
          <Typography sx={{ fontSize: "14px", color: "#475569", mt: 0.25 }}>{subtitle}</Typography>
        </Box>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          sx={{ border: `1px solid ${border}`, borderRadius: "10px", width: 44, height: 44, alignSelf: "flex-start" }}
        >
          <CloseIcon />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3.5, pt: "20px !important", pb: 1 }}>{children}</DialogContent>
      <DialogActions sx={{ px: 3.5, pb: 3, pt: 2, gap: 1 }}>{actions}</DialogActions>
    </Dialog>
  );
}

const dialogButtonSx = { height: 48, px: 3, fontSize: "14px", fontWeight: 700, borderRadius: "10px" };

function StockAlertsDialog({ open, onClose, alerts, canOpenInventory, onOpenInventory }) {
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      icon={WarningAmberRoundedIcon}
      accent={accents.amber}
      title="Low & out of stock"
      subtitle={
        alerts.length
          ? `${alerts.length} ${plural(alerts.length, "item")} ${alerts.length === 1 ? "needs" : "need"} attention · as of ${formatDate(today())}`
          : `All stock levels are healthy · as of ${formatDate(today())}`
      }
      actions={
        <>
          <Button variant="outlined" onClick={onClose} sx={{ ...dialogButtonSx, color: ink, borderColor: "#CBD5E1" }}>
            Close
          </Button>
          {canOpenInventory && (
            <Button variant="contained" onClick={onOpenInventory} sx={dialogButtonSx}>
              Open in inventory →
            </Button>
          )}
        </>
      }
    >
      {alerts.length === 0 ? (
        <EmptyText>Nothing is low or out of stock right now.</EmptyText>
      ) : (
        <Stack spacing={1.75}>
          {alerts.map((alert, index) => {
            const out = alert.status === "out";
            return (
              <Stack
                key={`${alert.kind}-${alert.name}-${index}`}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={2}
                sx={{
                  px: 2.25,
                  py: 2,
                  borderRadius: "12px",
                  border: `1px solid ${out ? "#FECACA" : "#FDE68A"}`,
                  bgcolor: out ? "#FEF2F2" : "#FFFBEB",
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: "16px", fontWeight: 700, color: ink }}>{alert.name}</Typography>
                  <Typography sx={{ fontSize: "14px", color: "#475569" }}>
                    {alert.kind === "finished" ? "Finished product" : "Raw material"} ·{" "}
                    {out ? "no stock left" : "marked low by the system"}
                  </Typography>
                </Box>
                <Stack alignItems="flex-end" spacing={0.75} sx={{ flexShrink: 0 }}>
                  <Typography sx={{ fontSize: "20px", fontWeight: 800, color: out ? "#B91C1C" : "#B45309", lineHeight: 1 }}>
                    {formatQuantity(alert.quantity, alert.unit)}
                  </Typography>
                  <StatusChip status={alert.status} />
                </Stack>
              </Stack>
            );
          })}
        </Stack>
      )}
    </DialogShell>
  );
}

function StatGrid({ stats }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: `repeat(${stats.length}, minmax(0, 1fr))` },
        gap: 1.5,
      }}
    >
      {stats.map((stat) => (
        <Box key={stat.label} sx={{ p: 2, border: `1px solid ${border}`, borderRadius: "12px", bgcolor: "#F8FAFC" }}>
          <Typography sx={{ fontSize: "12px", fontWeight: 600, color: muted, mb: 0.5 }}>{stat.label}</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 800, color: ink, lineHeight: 1.2 }}>{stat.value}</Typography>
          {stat.extra && <Box sx={{ mt: 0.75 }}>{stat.extra}</Box>}
        </Box>
      ))}
    </Box>
  );
}

function DetailsDialog({ detail, onClose, context }) {
  const navigate = useNavigate();
  const { dateLabel, milkTotal, milkItems, processing, dispatch, finished, materials, canAccess } = context;
  if (!detail) return null;

  const close = onClose;
  const goTo = (path, state) => {
    onClose();
    navigate(path, { state });
  };

  if (detail.type === "milk") {
    const { item } = detail;
    const share = milkTotal > 0 ? Math.round((num(item.quantity) / milkTotal) * 100) : 0;
    const rank =
      [...milkItems].sort((a, b) => num(b.quantity) - num(a.quantity)).findIndex((m) => m.name === item.name) + 1;
    return (
      <DialogShell
        open
        onClose={close}
        icon={LocalDrinkOutlinedIcon}
        accent={{ main: item.color, soft: `${item.color}22` }}
        title={item.name}
        subtitle={`Milk received · ${dateLabel}`}
        actions={
          <>
            <Button variant="outlined" onClick={close} sx={{ ...dialogButtonSx, color: ink, borderColor: "#CBD5E1" }}>
              Close
            </Button>
            {canAccess("milk-reception") && (
              <Button variant="contained" onClick={() => goTo("/milk-reception")} sx={dialogButtonSx}>
                Open milk reception →
              </Button>
            )}
          </>
        }
      >
        <StatGrid
          stats={[
            { label: "Quantity received", value: formatQuantity(item.quantity, "L") },
            { label: "Share of total", value: `${share}%` },
            { label: "Rank", value: `${rank} of ${milkItems.length}` },
          ]}
        />
        <Box sx={{ mt: 2.5 }}>
          <Typography sx={{ fontSize: "12px", color: muted, mb: 0.75 }}>
            {formatQuantity(item.quantity, "L")} of {formatQuantity(milkTotal, "L")} received
          </Typography>
          <Bar value={item.quantity} max={milkTotal} color={item.color} height={10} />
        </Box>
      </DialogShell>
    );
  }

  // Product / material detail — cross-reference every list on the dashboard.
  const { item } = detail;
  const isMaterial = detail.kind === "raw";
  const find = (list) => list.filter((entry) => sameName(entry.name, item.name));
  const processed = find(processing);
  const dispatched = find(dispatch);
  const stock = find(isMaterial ? materials : finished);
  const stockItem = stock[0];
  const stockState = stockItem ? stockStatus(stockItem) : null;

  const stats = isMaterial
    ? [
        {
          label: "Current stock",
          value: stockItem ? formatQuantity(stockItem.quantity, stockItem.unit) : "—",
          extra: stockState && <StatusChip status={stockState} />,
        },
      ]
    : [
        { label: `Processed · ${dateLabel}`, value: totalsByUnit(processed) || "0" },
        { label: `Dispatched · ${dateLabel}`, value: totalsByUnit(dispatched) || "0" },
        {
          label: "Current stock",
          value: stockItem ? formatQuantity(stockItem.quantity, stockItem.unit) : "Not tracked",
          extra: stockState && <StatusChip status={stockState} />,
        },
      ];

  return (
    <DialogShell
      open
      onClose={close}
      icon={isMaterial ? Inventory2OutlinedIcon : detail.accent?.icon || Inventory2OutlinedIcon}
      accent={detail.accent || accents.blue}
      title={item.name}
      subtitle={isMaterial ? "Raw material · current inventory" : `Finished product · ${dateLabel}`}
      actions={
        <>
          <Button variant="outlined" onClick={close} sx={{ ...dialogButtonSx, color: ink, borderColor: "#CBD5E1" }}>
            Close
          </Button>
          {canAccess("inventory") && (
            <Button
              variant="contained"
              onClick={() => goTo("/inventory", { tab: isMaterial ? "raw" : "finished" })}
              sx={dialogButtonSx}
            >
              Open in inventory →
            </Button>
          )}
        </>
      }
    >
      <StatGrid stats={stats} />
      {stockState === "out" && (
        <Alert severity="error" sx={{ mt: 2 }}>
          This item has no stock left.
        </Alert>
      )}
      {stockState === "low" && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          The system has marked this item as running low.
        </Alert>
      )}
    </DialogShell>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canAccess = (module) => canAccessModule(user?.role, module);

  const { control, setValue } = useForm({ defaultValues: { date: today() } });
  const selectedDate = useWatch({ control, name: "date" }) || today();

  // Holds the last successful summary and the date it belongs to, plus the
  // most recent request's outcome — so stale data is never mislabelled.
  const [state, setState] = useState({ requestDate: null, summaryDate: null, summary: null, error: "" });
  const [reloadKey, setReloadKey] = useState(0);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let active = true;
    getDashboardSummary(selectedDate)
      .then((data) => {
        if (active) setState({ requestDate: selectedDate, summaryDate: selectedDate, summary: data, error: "" });
      })
      .catch((requestError) => {
        if (active) {
          setState((prev) => ({
            ...prev,
            requestDate: selectedDate,
            error: getErrorMessage(requestError, "Unable to load dashboard."),
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDate, reloadKey]);

  const { summary, summaryDate, error } = state;
  const isFetching = state.requestDate !== selectedDate;

  const milkRaw = summary?.milkReceived?.byType;
  const milkItems = useMemo(
    () => (milkRaw || []).map((item, index) => ({ ...item, color: milkPalette[index % milkPalette.length] })),
    [milkRaw]
  );
  const milkTotal = num(summary?.milkReceived?.total);
  const processing = useMemo(() => summary?.processing?.products || [], [summary]);
  const dispatch = useMemo(() => summary?.dispatch?.products || [], [summary]);
  const finished = useMemo(() => summary?.inventory?.finishedProducts || [], [summary]);
  const materials = useMemo(() => summary?.inventory?.rawMaterials || [], [summary]);

  const alerts = useMemo(() => {
    const tag = (kind) => (item) => ({ ...item, kind, status: stockStatus(item) });
    return [...finished.map(tag("finished")), ...materials.map(tag("raw"))]
      .filter((item) => item.status !== "in")
      .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === "out" ? -1 : 1));
  }, [finished, materials]);

  if (!summary) {
    if (error && !isFetching) {
      return (
        <Paper elevation={0} sx={{ ...cardSx, height: "auto", borderColor: "#FECACA", bgcolor: "#FEF2F2" }}>
          <Typography sx={{ color: "#B91C1C", fontWeight: 600, mb: 1.5 }}>Unable to load dashboard: {error}</Typography>
          <Button variant="contained" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </Paper>
      );
    }
    return (
      <Box sx={{ pt: 2 }}>
        <LinearProgress sx={{ mb: 2, maxWidth: 320 }} />
        <Typography sx={{ color: muted, fontSize: "14px" }}>Loading dashboard…</Typography>
      </Box>
    );
  }

  const dataDateLabel = formatDate(summaryDate);
  const isToday = summaryDate === today();
  const activityTitle = isToday ? "Today's activity" : `Activity on ${dataDateLabel}`;
  const dayWord = isToday ? " today" : "";
  const processedTotal = totalsByUnit(processing);
  const dispatchedTotal = totalsByUnit(dispatch);

  const openInventory = () => {
    setAlertsOpen(false);
    navigate("/inventory", { state: { tab: alerts[0]?.kind === "raw" ? "raw" : "finished" } });
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0, maxWidth: 1400, mx: "auto" }}>
      {/* Page header */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "flex-end" }}
        spacing={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography sx={{ fontSize: { xs: "24px", md: "28px" }, fontWeight: 800, color: ink, letterSpacing: "-0.03em", lineHeight: 1.15 }}>
            Dashboard
          </Typography>
          <Typography sx={{ fontSize: "15px", color: "#475569", mt: 0.75 }}>
            Daily plant activity and current inventory
          </Typography>
        </Box>
        <Box>
          <Typography component="label" sx={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", mb: 0.75 }}>
            Report date
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: { xs: 190, sm: 210 },
                // MUI X v9 pickers render PickersOutlinedInput, not OutlinedInput — target both.
                "& .MuiPickersOutlinedInput-root, & .MuiOutlinedInput-root": {
                  height: 40,
                  borderRadius: "8px !important",
                  fontSize: "14px",
                  fontWeight: 500,
                },
              }}
            >
              <FormDatePicker control={control} name="date" format="DD-MM-YYYY" />
            </Box>
            <Button
              variant="outlined"
              disabled={selectedDate === today()}
              onClick={() => setValue("date", today(), { shouldDirty: true })}
              sx={{
                height: 40,
                px: 2.25,
                fontSize: "13px",
                fontWeight: 600,
                borderRadius: "8px",
                borderColor: "#BFDBFE",
                bgcolor: "#EFF6FF",
                color: "#2563EB",
                "&:hover": { borderColor: "#2563EB", bgcolor: "#DBEAFE" },
                "&.Mui-disabled": { borderColor: "#E5E7EB", bgcolor: "#FFFFFF", color: "#94A3B8" },
              }}
            >
              Today
            </Button>
          </Stack>
        </Box>
      </Stack>

      {error && !isFetching && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </Button>
          }
        >
          Couldn't load {formatDate(state.requestDate)}: {error}
          {summaryDate !== state.requestDate && ` Showing ${dataDateLabel} instead.`}
        </Alert>
      )}

      <Box sx={{ position: "relative" }}>
        {isFetching && <LinearProgress sx={{ position: "absolute", top: -14, left: 0, right: 0, height: 3 }} />}

        {/* KPI row */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
            gap: 2.5,
            mb: 4.5,
            opacity: isFetching ? 0.6 : 1,
            transition: "opacity .2s ease",
          }}
        >
          <KpiCard
            title="Milk Received"
            value={formatNumber(milkTotal)}
            unit="L"
            note={`${milkItems.length} ${plural(milkItems.length, "milk type")} · ${dataDateLabel}`}
            icon={LocalDrinkOutlinedIcon}
            accent={accents.blue}
          />
          <KpiCard
            title="Products Processed"
            value={processing.length}
            unit={plural(processing.length, "product")}
            note={processedTotal ? `${processedTotal} produced in total` : "Nothing processed on this date"}
            icon={LightModeOutlinedIcon}
            accent={accents.teal}
          />
          <KpiCard
            title="Products Dispatched"
            value={dispatch.length}
            unit={plural(dispatch.length, "product")}
            note={dispatchedTotal ? `${dispatchedTotal} sent out in total` : "Nothing dispatched on this date"}
            icon={LocalShippingOutlinedIcon}
            accent={accents.purple}
          />
          <KpiCard
            title="Stock Alerts"
            value={alerts.length}
            unit={plural(alerts.length, "item")}
            icon={WarningAmberRoundedIcon}
            accent={accents.amber}
            valueColor={alerts.length ? "#B45309" : "#15803D"}
            action={
              <ButtonBase
                onClick={() => setAlertsOpen(true)}
                sx={{ fontSize: "14px", fontWeight: 600, color: "#2563EB", borderRadius: "4px", "&:hover": { textDecoration: "underline" } }}
              >
                {alerts.length ? "View low & out of stock →" : "All stock healthy · view →"}
              </ButtonBase>
            }
          />
        </Box>

        {/* Activity */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "baseline" }}
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Typography sx={sectionTitleSx}>{activityTitle}</Typography>
          <Typography sx={{ fontSize: "14px", color: muted }}>
            {dataDateLabel} · click a milk type or product for details
          </Typography>
        </Stack>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
            gap: 2.5,
            mb: 5,
            opacity: isFetching ? 0.6 : 1,
            transition: "opacity .2s ease",
          }}
        >
          <Box sx={{ minWidth: 0, gridColumn: { md: "span 2", lg: "auto" } }}>
            <MilkByType items={milkItems} total={milkTotal} onSelect={(item) => setDetail({ type: "milk", item })} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <ProductActivity
              title={`Products processed${dayWord}`}
              items={processing}
              accent={accents.teal}
              emptyText="No products processed on this date."
              onSelect={(item) =>
                setDetail({ type: "product", kind: "finished", item, accent: { ...accents.teal, icon: LightModeOutlinedIcon } })
              }
            />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <ProductActivity
              title={`Products dispatched${dayWord}`}
              items={dispatch}
              accent={accents.purple}
              emptyText="No products dispatched on this date."
              onSelect={(item) =>
                setDetail({ type: "product", kind: "finished", item, accent: { ...accents.purple, icon: LocalShippingOutlinedIcon } })
              }
            />
          </Box>
        </Box>
      </Box>

      {/* Inventory */}
      <Typography sx={{ ...sectionTitleSx, mb: 2 }}>Current inventory</Typography>
      <InventoryPanel
        finished={finished}
        materials={materials}
        onSelect={(item, tab) => setDetail({ type: "product", kind: tab, item })}
      />

      <StockAlertsDialog
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        alerts={alerts}
        canOpenInventory={canAccess("inventory")}
        onOpenInventory={openInventory}
      />
      <DetailsDialog
        detail={detail}
        onClose={() => setDetail(null)}
        context={{
          dateLabel: dataDateLabel,
          milkTotal,
          milkItems,
          processing,
          dispatch,
          finished,
          materials,
          canAccess,
        }}
      />
    </Box>
  );
}
