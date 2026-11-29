import { useMemo, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  ButtonBase,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Snackbar,
  Alert,
  InputAdornment,
  LinearProgress,
} from "@mui/material";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LocalDrinkOutlinedIcon from "@mui/icons-material/LocalDrinkOutlined";

import ContractNotice from "../components/common/ContractNotice";
import DeleteConfirmDialog from "../components/common/DeleteConfirmDialog";
import LockedField from "../components/common/LockedField";
import FormDatePicker from "../components/common/FormDatePicker";
import FormTimePicker from "../components/common/FormTimePicker";
import { BRAND, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  IconBadge,
  MilkTypeDot,
  ShiftPill,
  StatTile,
  InfoGrid,
  FieldLabel,
  DetailDialogShell,
  RowActions,
  SearchBox,
  DateFilter,
  FilterSelect,
  FilterToolbar,
  TableHeader,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getReceptions,
  createReception,
  deleteReception,
  normalizeMilkBatch,
} from "../services/receptionService";
import { getBatchById } from "../services/batchApi";
import useAuth from "../context/useAuth";
import { canDeleteOperationalRecords } from "../auth/roleAccess";
import { getLocalDate, getLocalTime, formatDisplayDate, matchesDateFilter } from "../utils/dateTime";
import { getErrorMessage } from "../utils/errorMessage";

const MILK_TYPES = ["Cow", "Buffalo", "Goat", "Sahiwal"];
const SHIFTS = [
  { value: "Morning", icon: <LightModeOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "Evening", icon: <DarkModeOutlinedIcon sx={{ fontSize: 16 }} /> },
];
const PAGE_SIZE = 10;

const labelSx = { fontSize: "12px", fontWeight: 600, color: "#374151", mb: 0.5 };

const optionSx = (selected) => ({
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

const getRowId = (row) => row.id || row.batchId;

// Preview of the next sequential ID for the chosen date (MR-YYYYMMDD-NNN).
// The backend assigns the real ID on save.
const previewNextBatchId = (receptions, date) => {
  if (!date) return "";
  const prefix = `MR-${date.replaceAll("-", "")}-`;
  const maxSeq = receptions.reduce((max, r) => {
    if (!r.batchId?.startsWith(prefix)) return max;
    const seq = Number(r.batchId.slice(prefix.length));
    return Number.isFinite(seq) ? Math.max(max, seq) : max;
  }, 0);
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
};

export default function MilkReception() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDeleteBatches = canDeleteOperationalRecords(user?.role);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const {
    data: receptionQueryData,
    isLoading,
    isError: receptionQueryFailed,
    error: receptionQueryError,
  } = useQuery({
    queryKey: ["receptions"],
    queryFn: getReceptions,
  });

  const selectedBatchId = selectedRecord?.id;
  const selectedBatchQuery = useQuery({
    queryKey: ["milk-batch", selectedBatchId],
    queryFn: () => getBatchById(selectedBatchId),
    enabled: Boolean(selectedBatchId),
  });

  const receptions = useMemo(() => receptionQueryData?.data || [], [receptionQueryData]);
  const backendPersisted = receptionQueryData?.backendPersisted ?? false;
  const contractNotice = receptionQueryData?.contractNotice;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      milkBatchId: "",
      milkType: "Cow",
      quantity: "1250",
      date: getLocalDate(),
      shift: "Morning",
      time: getLocalTime(),
      remarks: "",
    },
  });

  const watchedDate = useWatch({ control, name: "date" });
  const nextBatchId = previewNextBatchId(receptions, watchedDate);

  const filteredReceptions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return receptions.filter(
      (r) =>
        (!typeFilter || r.milkType === typeFilter) &&
        matchesDateFilter(r.date, dateFilter) &&
        (!term || String(r.batchId || "").toLowerCase().includes(term))
    );
  }, [receptions, typeFilter, dateFilter, search]);

  const visibleReceptions = filteredReceptions.slice(0, visibleCount);
  const totalLitres = filteredReceptions.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);

  const resetPaging = () => setVisibleCount(PAGE_SIZE);

  // Milk types present in the data, so new types show up without code changes.
  const milkTypeOptions = useMemo(
    () => [...new Set(receptions.map((r) => r.milkType).filter(Boolean))].sort(),
    [receptions]
  );
  const activeFilterCount = [typeFilter, dateFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setTypeFilter("");
    setDateFilter("");
    setSearch("");
    resetPaging();
  };

  const createMutation = useMutation({
    mutationFn: createReception,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receptions"] });
      queryClient.invalidateQueries({ queryKey: ["quality-test-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      setSnackbar({
        open: true,
        message: "Milk reception batch recorded successfully!",
        severity: "success",
      });
      reset({
        milkBatchId: "",
        milkType: "Cow",
        quantity: "",
        date: getLocalDate(),
        shift: "Morning",
        time: getLocalTime(),
        remarks: "",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to record milk reception"),
        severity: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteReception,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["receptions"] });
      setDeleteTarget(null);
      setSnackbar({
        open: true,
        message: "Reception record deleted successfully.",
        severity: "info",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to delete reception record"),
        severity: "error",
      });
    },
  });

  const onSubmit = (formData) => {
    createMutation.mutate(formData);
  };

  const detailRecord = selectedBatchQuery.data
    ? normalizeMilkBatch(selectedBatchQuery.data)
    : selectedRecord;

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, color: BRAND.ink, mb: 0.5, fontSize: "26px", letterSpacing: "-0.02em" }}
        >
          Milk Reception
        </Typography>
        <Typography sx={{ fontSize: "13px", color: "#6B7280" }}>
          Record incoming milk and create a milk batch.
        </Typography>
      </Box>

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {receptionQueryFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(receptionQueryError, "Could not load milk batches.")}
        </Alert>
      )}
      {selectedBatchQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(selectedBatchQuery.error, "Could not load the selected milk batch.")}
        </Alert>
      )}

      {/* Form Card: New Milk Reception */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}>
          <IconBadge icon={<AddRoundedIcon />} size={34} />
          <Typography sx={{ fontSize: "17px", fontWeight: 700, color: BRAND.ink }}>
            New Milk Reception
          </Typography>
        </Box>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2.5}>
            {/* Row 1: Milk Batch ID & Milk Type */}
            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField
                label="Milk Batch ID"
                value=""
                bottomNote="Auto-generated when the reception is saved"
              />
              {nextBatchId && (
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 1,
                    mt: 0.75,
                    px: 1.25,
                    py: 0.25,
                    borderRadius: "999px",
                    bgcolor: BRAND.soft,
                  }}
                >
                  <Typography sx={{ fontSize: "10px", fontWeight: 700, color: BRAND.muted }}>
                    NEXT ID
                  </Typography>
                  <Typography
                    sx={{ fontSize: "12px", fontWeight: 700, color: BRAND.main, letterSpacing: "0.04em" }}
                  >
                    {nextBatchId}
                  </Typography>
                </Box>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Milk Type</Typography>
              <Controller
                name="milkType"
                control={control}
                rules={{ required: "Milk type is required" }}
                render={({ field }) => (
                  <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 1 }}>
                    {MILK_TYPES.map((type) => (
                      <ButtonBase
                        key={type}
                        onClick={() => field.onChange(type)}
                        aria-pressed={field.value === type}
                        sx={optionSx(field.value === type)}
                      >
                        <MilkTypeDot type={type} />
                        {type}
                      </ButtonBase>
                    ))}
                  </Box>
                )}
              />
            </Grid>

            {/* Row 2: Quantity */}
            <Grid size={{ xs: 12 }}>
              <Typography sx={labelSx}>Quantity (Litres)</Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="e.g. 1250"
                type="number"
                slotProps={{
                  htmlInput: { step: "any" },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <Typography sx={{ fontSize: "13px", fontWeight: 600, color: BRAND.muted }}>L</Typography>
                      </InputAdornment>
                    ),
                  },
                }}
                {...register("quantity", {
                  required: "Quantity is required",
                  min: { value: 1, message: "Quantity must be greater than 0" },
                  max: { value: 50000, message: "Quantity exceeds max allowable single intake" },
                })}
                error={Boolean(errors.quantity)}
                helperText={errors.quantity?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            {/* Row 3: Date & Shift */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Date</Typography>
              <FormDatePicker
                control={control}
                name="date"
                rules={{ required: "Date is required" }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Shift</Typography>
              <Controller
                name="shift"
                control={control}
                render={({ field }) => (
                  <Box sx={{ display: "flex", gap: 1 }}>
                    {SHIFTS.map((shift) => (
                      <ButtonBase
                        key={shift.value}
                        onClick={() => field.onChange(shift.value)}
                        aria-pressed={field.value === shift.value}
                        sx={optionSx(field.value === shift.value)}
                      >
                        {shift.icon}
                        {shift.value}
                      </ButtonBase>
                    ))}
                  </Box>
                )}
              />
            </Grid>

            {/* Row 4: Time & Batch info */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Time</Typography>
              <FormTimePicker
                control={control}
                name="time"
                rules={{ required: "Time is required" }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }} sx={{ display: "flex", alignItems: "flex-end" }}>
              <Box
                sx={{
                  width: "100%",
                  minHeight: 40,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  borderRadius: "8px",
                  bgcolor: BRAND.soft,
                  color: "#1E3A8A",
                }}
              >
                <InfoOutlinedIcon sx={{ fontSize: 18, color: BRAND.main }} />
                <Typography sx={{ fontSize: "12px" }}>
                  Batch ID will be assigned when the reception is saved.
                </Typography>
              </Box>
            </Grid>
          </Grid>

          {/* Form Actions */}
          <Box
            sx={{ display: "flex", justifyContent: "flex-end", mt: 3, pt: 2.5, borderTop: "1px solid #EEF0F2" }}
          >
            <Button
              type="submit"
              variant="contained"
              disabled={createMutation.isPending}
              startIcon={
                createMutation.isPending ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <CheckRoundedIcon />
                )
              }
              sx={{ fontSize: "13px", px: 3, py: 1, borderRadius: "8px" }}
            >
              Save Reception
            </Button>
          </Box>
        </form>
      </Paper>

      {/* Table Card: Recent Milk Reception */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Recent Milk Reception"
          subtitle={`Latest receptions · showing ${visibleReceptions.length} of ${filteredReceptions.length} · ${totalLitres.toLocaleString()} L`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Milk type"
            allLabel="All types"
            options={milkTypeOptions}
            value={typeFilter}
            renderIcon={(type) => <MilkTypeDot type={type} />}
            onChange={(value) => {
              setTypeFilter(value);
              resetPaging();
            }}
          />
          <DateFilter
            value={dateFilter}
            onChange={(value) => {
              setDateFilter(value);
              resetPaging();
            }}
          />
        </FilterToolbar>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headCellSx, pl: 3 }}>Date</TableCell>
                <TableCell sx={headCellSx}>Batch ID</TableCell>
                <TableCell sx={headCellSx}>Milk Type</TableCell>
                <TableCell align="right" sx={headCellSx}>Quantity</TableCell>
                <TableCell sx={headCellSx}>Shift</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={24} />
                  </TableCell>
                </TableRow>
              ) : visibleReceptions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5, color: BRAND.muted }}>
                    {receptions.length === 0
                      ? "No milk receptions recorded yet."
                      : "No receptions match your filters."}
                  </TableCell>
                </TableRow>
              ) : (
                visibleReceptions.map((row) => (
                  <TableRow key={getRowId(row)} hover>
                    <TableCell sx={{ ...bodyCellSx, pl: 3 }}>{formatDisplayDate(row.date)}</TableCell>
                    <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.03em" }}>
                      {row.batchId}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
                        <MilkTypeDot type={row.milkType} />
                        {row.milkType}
                      </Box>
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {row.quantity?.toLocaleString()} L
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <ShiftPill shift={row.shift} />
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                      <RowActions
                        onView={() => setSelectedRecord(row)}
                        onDelete={canDeleteBatches ? () => setDeleteTarget(row) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredReceptions.length - visibleReceptions.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more receptions"
        />
      </Paper>

      {/* Details Modal */}
      {detailRecord && (
        <ReceptionDetailsDialog
          open={Boolean(selectedRecord)}
          onClose={() => setSelectedRecord(null)}
          record={detailRecord}
        />
      )}

      {/* Delete Confirmation */}
      {canDeleteBatches && (
        <DeleteConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(getRowId(deleteTarget))}
          loading={deleteMutation.isPending}
          details={
            deleteTarget && [
              { label: "Batch ID", value: deleteTarget.batchId },
              { label: "Date", value: formatDisplayDate(deleteTarget.date) },
              {
                label: "Milk type",
                value: (
                  <>
                    <MilkTypeDot type={deleteTarget.milkType} />
                    {deleteTarget.milkType}
                  </>
                ),
              },
              {
                label: "Quantity · Shift",
                value: `${deleteTarget.quantity?.toLocaleString()} L · ${deleteTarget.shift}`,
              },
            ]
          }
        />
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          sx={{ borderRadius: "8px" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function ReceptionDetailsDialog({ open, onClose, record }) {
  const quantity = Number(record.quantity) || 0;
  // Falls back to the full quantity when the API does not report what is left.
  const left = Number(record.milkLeft ?? record.remainingQuantity ?? quantity) || 0;
  const pct = quantity > 0 ? Math.min(100, Math.round((left / quantity) * 100)) : 0;

  return (
    <DetailDialogShell
      open={open}
      onClose={onClose}
      title="Milk Reception Batch Details"
      icon={<LocalDrinkOutlinedIcon />}
    >
      <Box sx={{ display: "flex", gap: 1.5 }}>
        <StatTile
          label="Milk Type"
          value={
            <>
              <MilkTypeDot type={record.milkType} size={10} />
              {record.milkType || "-"}
            </>
          }
        />
        <StatTile label="Quantity" value={`${quantity.toLocaleString()} L`} />
      </Box>

      <Box sx={{ p: 1.75, border: "1px solid #BFDBFE", borderRadius: "10px" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <FieldLabel>Milk Left</FieldLabel>
          <Typography sx={{ fontSize: "17px", fontWeight: 700, color: BRAND.main }}>
            {left.toLocaleString()} L
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={pct}
          sx={{
            height: 8,
            borderRadius: 4,
            bgcolor: "#E2E8F0",
            "& .MuiLinearProgress-bar": { bgcolor: BRAND.main, borderRadius: 5 },
          }}
        />
        <Typography sx={{ fontSize: "12px", color: "#475569", mt: 0.75 }}>
          {pct}% of this batch is still available
        </Typography>
      </Box>

      <InfoGrid
        items={[
          { label: "Batch ID", value: record.batchId || "-" },
          { label: "Date", value: formatDisplayDate(record.date) },
          { label: "Shift", value: <ShiftPill shift={record.shift} /> },
          { label: "Time", value: record.time || "-" },
        ]}
      />
    </DetailDialogShell>
  );
}
