import { useState, useMemo } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Snackbar,
  Alert,
  MenuItem,
  Select,
  FormControl,
  FormHelperText,
} from "@mui/material";

import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";

import LockedField from "../components/common/LockedField";
import ContractNotice from "../components/common/ContractNotice";
import DeleteConfirmDialog from "../components/common/DeleteConfirmDialog";
import FormDatePicker from "../components/common/FormDatePicker";
import FormTimePicker from "../components/common/FormTimePicker";
import { BRAND, labelSx, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  PageHeader,
  CardHeader,
  TableHeader,
  TableStateRow,
  DateFilter,
  FilterSelect,
  FilterToolbar,
  OptionTiles,
  StatusPill,
  UnitAdornment,
  FormFooter,
  SubmitButton,
  NoteBox,
  MilkTypeDot,
  StatTile,
  InfoGrid,
  DetailDialogShell,
  RowActions,
  SearchBox,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getStorageRecords,
  getAvailableBatchesForStorage,
  createStorageRecord,
  deleteStorageRecord,
} from "../services/storageService";
import useAuth from "../context/useAuth";
import { canDeleteOperationalRecords } from "../auth/roleAccess";
import {
  getLocalDate,
  getLocalTime,
  formatDisplayDate,
  formatDisplayTime,
  matchesDateFilter,
} from "../utils/dateTime";
import { getErrorMessage } from "../utils/errorMessage";

const SILOS = ["Silo 01", "Silo 02", "Silo 03", "Silo 04"];
const PAGE_SIZE = 10;

const getRowId = (row) => row.id || row.storageRecordId;

const fmtTemp = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toFixed(1)} °C` : "-";
};

const fmtLitres = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString()} L` : "-";
};

function MilkTypeLabel({ type }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
      <MilkTypeDot type={type} />
      {type || "-"}
    </Box>
  );
}

export default function RawMilkStorage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDeleteStorageRecords = canDeleteOperationalRecords(user?.role);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [dateFilter, setDateFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const {
    data: storageQueryData,
    isLoading,
    isError: storageQueryFailed,
    error: storageQueryError,
  } = useQuery({
    queryKey: ["storage-records"],
    queryFn: getStorageRecords,
  });

  const {
    data: availableBatches = [],
    isError: availableBatchesFailed,
    error: availableBatchesError,
  } = useQuery({
    queryKey: ["storage-available-batches"],
    queryFn: getAvailableBatchesForStorage,
  });

  const records = useMemo(() => storageQueryData?.data || [], [storageQueryData]);
  const backendPersisted = storageQueryData?.backendPersisted ?? false;
  const contractNotice = storageQueryData?.contractNotice;

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter(
      (r) =>
        matchesDateFilter(r.date, dateFilter) &&
        (!typeFilter || r.milkType === typeFilter) &&
        (!term ||
          String(r.batchId || "").toLowerCase().includes(term) ||
          String(r.storageRecordId || "").toLowerCase().includes(term))
    );
  }, [records, dateFilter, typeFilter, search]);
  const visibleRecords = filteredRecords.slice(0, visibleCount);
  const totalLitres = filteredRecords.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  const resetPaging = () => setVisibleCount(PAGE_SIZE);

  const milkTypeOptions = useMemo(
    () => [...new Set(records.map((r) => r.milkType).filter(Boolean))].sort(),
    [records]
  );
  const activeFilterCount = [typeFilter, dateFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setTypeFilter("");
    setDateFilter("");
    setSearch("");
    resetPaging();
  };

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      batchId: "",
      siloNumber: "Silo 01",
      temperature: "4.0",
      storageDate: getLocalDate(),
      storageTime: getLocalTime(),
      remarks: "",
    },
  });

  const watchedBatchId = useWatch({ control, name: "batchId", defaultValue: "" });

  const selectedBatch = useMemo(
    () => availableBatches.find((batch) => batch.batchId === watchedBatchId),
    [availableBatches, watchedBatchId]
  );

  const createMutation = useMutation({
    mutationFn: createStorageRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storage-records"] });
      queryClient.invalidateQueries({ queryKey: ["storage-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["processing-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      setSnackbar({
        open: true,
        message: "Storage record saved successfully!",
        severity: "success",
      });
      reset({
        batchId: "",
        siloNumber: "Silo 01",
        temperature: "4.0",
        storageDate: getLocalDate(),
        storageTime: getLocalTime(),
        remarks: "",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to save storage record"),
        severity: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStorageRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storage-records"] });
      setDeleteTarget(null);
      setSnackbar({
        open: true,
        message: "Storage record deleted.",
        severity: "info",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to delete storage record"),
        severity: "error",
      });
    },
  });

  const onSubmit = (formData) => {
    createMutation.mutate({
      ...formData,
      quantity: selectedBatch?.quantity,
      milkType: selectedBatch?.milkType,
      date: formData.storageDate,
      time: formData.storageTime,
    });
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="Raw Milk Storage"
        subtitle="Store quality-tested milk batches in silos and monitor storage conditions."
      />

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {storageQueryFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(storageQueryError, "Could not load storage records.")}
        </Alert>
      )}
      {availableBatchesFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(availableBatchesError, "Could not load batches ready for storage.")}
        </Alert>
      )}

      {/* Form Card: Add Milk to Storage */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <CardHeader icon={<WarehouseOutlinedIcon />} title="Add Milk to Storage" />

        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2.5}>
            {/* Row 1: Milk Batch ID & Storage Record ID */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Milk Batch ID</Typography>
              <Controller
                name="batchId"
                control={control}
                rules={{ required: "Milk Batch ID is required" }}
                render={({ field }) => (
                  <FormControl fullWidth size="small" error={Boolean(errors.batchId)}>
                    <Select
                      {...field}
                      displayEmpty
                      sx={{ fontSize: "13px" }}
                      renderValue={(value) =>
                        value ? (
                          <Typography component="span" sx={{ fontSize: "13px", fontWeight: 500 }}>
                            {value}
                          </Typography>
                        ) : (
                          <Typography component="span" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                            Select a quality-tested batch...
                          </Typography>
                        )
                      }
                    >
                      {availableBatches.length === 0 && (
                        <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                          No tested batches are waiting for storage
                        </MenuItem>
                      )}
                      {availableBatches.map((b) => (
                        <MenuItem key={b.batchId} value={b.batchId} sx={{ fontSize: "13px" }}>
                          {b.batchId}
                          {b.milkType ? ` · ${b.milkType}` : ""}
                          {Number.isFinite(Number(b.quantity)) ? ` · ${fmtLitres(b.quantity)}` : ""}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.batchId && <FormHelperText>{errors.batchId.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField
                label="Storage Record ID"
                bottomNote="Auto-generated when the record is saved"
              />
            </Grid>

            {/* Row 2: Auto-filled batch details */}
            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField
                label="Milk Type"
                topSubtitle="From selected batch"
                value={selectedBatch?.milkType}
                placeholder="Select a batch first"
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField
                label="Quantity (Litres)"
                topSubtitle="From selected batch"
                value={selectedBatch ? fmtLitres(selectedBatch.quantity) : ""}
                placeholder="Select a batch first"
              />
            </Grid>

            {/* Row 3: Silo */}
            <Grid size={{ xs: 12 }}>
              <Typography sx={labelSx}>Silo Number</Typography>
              <Controller
                name="siloNumber"
                control={control}
                rules={{ required: "Silo is required" }}
                render={({ field }) => (
                  <OptionTiles options={SILOS} value={field.value} onChange={field.onChange} />
                )}
              />
            </Grid>

            {/* Row 4: Temperature, Date, Time */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Storage Temperature (°C)</Typography>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 4.0"
                slotProps={{
                  htmlInput: { step: "0.1" },
                  input: { endAdornment: <UnitAdornment unit="°C" /> },
                }}
                {...register("temperature", {
                  required: "Storage temperature is required",
                  min: { value: 0, message: "Min temp is 0°C" },
                  max: { value: 15, message: "Temp must remain under 15°C for cold storage" },
                })}
                error={Boolean(errors.temperature)}
                helperText={errors.temperature?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Storage Date</Typography>
              <FormDatePicker
                control={control}
                name="storageDate"
                rules={{ required: "Storage date is required" }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Storage Time</Typography>
              <FormTimePicker
                control={control}
                name="storageTime"
                rules={{ required: "Storage time is required" }}
              />
            </Grid>

            {/* Row 5: Remarks */}
            <Grid size={{ xs: 12 }}>
              <Typography sx={labelSx}>Remarks</Typography>
              <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                placeholder="Optional"
                {...register("remarks")}
                sx={{ "& textarea": { fontSize: "13px" } }}
              />
            </Grid>
          </Grid>

          <FormFooter note="Only batches that completed Quality Testing are listed. The Milk Batch ID stays linked to this storage record.">
            <SubmitButton pending={createMutation.isPending}>Save Storage Record</SubmitButton>
          </FormFooter>
        </form>
      </Paper>

      {/* Table Card: Recent Storage Records */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Recent Storage Records"
          subtitle={`Latest records · showing ${visibleRecords.length} of ${filteredRecords.length} · ${totalLitres.toLocaleString()} L`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            placeholder="Search batch / record ID"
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
                <TableCell sx={headCellSx}>Silo</TableCell>
                <TableCell align="right" sx={headCellSx}>Temperature</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableStateRow
                colSpan={7}
                loading={isLoading}
                empty={visibleRecords.length === 0}
                message={
                  records.length === 0
                    ? "No storage records found."
                    : "No storage records match your filters."
                }
              />
              {!isLoading &&
                visibleRecords.map((row) => (
                  <TableRow key={getRowId(row)} hover>
                    <TableCell sx={{ ...bodyCellSx, pl: 3 }}>{formatDisplayDate(row.date)}</TableCell>
                    <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.03em" }}>
                      {row.batchId}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <MilkTypeLabel type={row.milkType} />
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {fmtLitres(row.quantity)}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <StatusPill label={row.siloNumber || "-"} tone="indigo" />
                    </TableCell>
                    <TableCell align="right" sx={bodyCellSx}>
                      <StatusPill label={fmtTemp(row.temperature)} tone="sky" />
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                      <RowActions
                        onView={() => setSelectedRecord(row)}
                        onDelete={canDeleteStorageRecords ? () => setDeleteTarget(row) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredRecords.length - visibleRecords.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more storage records"
        />

        <Box sx={{ px: 3, pb: 1.5, pt: filteredRecords.length > visibleRecords.length ? 0 : 2 }}>
          <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>
            Quantity in litres · Temperature is recorded at the time of storage.
          </Typography>
        </Box>
      </Paper>

      {/* Details Modal */}
      {selectedRecord && (
        <DetailDialogShell
          open
          onClose={() => setSelectedRecord(null)}
          title="Raw Milk Storage Record Details"
          icon={<WarehouseOutlinedIcon />}
        >
          <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
            <StatTile
              label="Milk Type"
              value={
                <>
                  <MilkTypeDot type={selectedRecord.milkType} size={10} />
                  {selectedRecord.milkType || "-"}
                </>
              }
            />
            <StatTile label="Quantity" value={fmtLitres(selectedRecord.quantity)} />
            <StatTile label="Temperature" value={fmtTemp(selectedRecord.temperature)} highlight />
          </Box>
          <InfoGrid
            items={[
              { label: "Storage Record ID", value: selectedRecord.storageRecordId || "-" },
              { label: "Batch ID", value: selectedRecord.batchId || "-" },
              { label: "Silo", value: selectedRecord.siloNumber || "-" },
              { label: "Storage Date", value: formatDisplayDate(selectedRecord.date) },
              { label: "Storage Time", value: formatDisplayTime(selectedRecord.time) },
            ]}
          />
          {selectedRecord.remarks && <NoteBox>{selectedRecord.remarks}</NoteBox>}
        </DetailDialogShell>
      )}

      {/* Delete Confirmation */}
      {canDeleteStorageRecords && (
        <DeleteConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(getRowId(deleteTarget))}
          loading={deleteMutation.isPending}
          details={
            deleteTarget && [
              { label: "Batch ID", value: deleteTarget.batchId },
              { label: "Storage date", value: formatDisplayDate(deleteTarget.date) },
              { label: "Milk type", value: <MilkTypeLabel type={deleteTarget.milkType} /> },
              {
                label: "Quantity · Silo",
                value: `${fmtLitres(deleteTarget.quantity)} · ${deleteTarget.siloNumber || "-"}`,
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
