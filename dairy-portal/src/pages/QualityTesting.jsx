import { useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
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
  MenuItem,
  Select,
  FormControl,
  FormHelperText,
  InputAdornment,
} from "@mui/material";

import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import ContractNotice from "../components/common/ContractNotice";
import DeleteConfirmDialog from "../components/common/DeleteConfirmDialog";
import FormDatePicker from "../components/common/FormDatePicker";
import FormTimePicker from "../components/common/FormTimePicker";
import { BRAND, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  IconBadge,
  StatTile,
  InfoGrid,
  FieldLabel,
  DetailDialogShell,
  RowActions,
  SearchBox,
  DateFilter,
  FilterToolbar,
  TableHeader,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getQualityTests,
  getAvailableBatchesForTesting,
  createQualityTest,
  deleteQualityTest,
} from "../services/qualityService";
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

const PAGE_SIZE = 10;
const DEFAULT_REMARKS = "Quality measurements recorded for the received milk sample.";

const labelSx = { fontSize: "12px", fontWeight: 600, color: "#374151", mb: 0.5 };
const numberInputSx = { "& input": { fontSize: "13px" } };

const unitAdornment = (unit) => ({
  endAdornment: (
    <InputAdornment position="end">
      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: BRAND.muted }}>{unit}</Typography>
    </InputAdornment>
  ),
});

const fmt = (value, digits) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(digits) : "-";
};

const getRowId = (row) => row.id || row.batchId;

function TemperaturePill({ value }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 1.25,
        py: 0.25,
        borderRadius: "999px",
        bgcolor: "#E0F2FE",
        color: "#075985",
        fontSize: "12px",
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {fmt(value, 1)} °C
    </Box>
  );
}

export default function QualityTesting() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDeleteTests = canDeleteOperationalRecords(user?.role);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { data: testsQueryData, isLoading } = useQuery({
    queryKey: ["quality-tests"],
    queryFn: getQualityTests,
  });

  const {
    data: availableBatches = [],
    isError: availableBatchesError,
    error: availableBatchesErrorDetails,
  } = useQuery({
    queryKey: ["quality-test-available-batches"],
    queryFn: getAvailableBatchesForTesting,
  });

  const tests = useMemo(() => testsQueryData?.data || [], [testsQueryData]);
  const backendPersisted = testsQueryData?.backendPersisted ?? false;
  const contractNotice = testsQueryData?.contractNotice;

  const filteredTests = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tests.filter(
      (t) =>
        matchesDateFilter(t.testDate, dateFilter) &&
        (!term || String(t.batchId || "").toLowerCase().includes(term))
    );
  }, [tests, search, dateFilter]);
  const visibleTests = filteredTests.slice(0, visibleCount);
  const activeFilterCount = [dateFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setDateFilter("");
    setSearch("");
    setVisibleCount(PAGE_SIZE);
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
      fat: "3.80",
      snf: "8.50",
      temperature: "6.0",
      testDate: getLocalDate(),
      testTime: getLocalTime(),
      remarks: DEFAULT_REMARKS,
    },
  });

  const createMutation = useMutation({
    mutationFn: createQualityTest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quality-tests"] });
      queryClient.invalidateQueries({ queryKey: ["quality-test-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["storage-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      setSnackbar({
        open: true,
        message: "Quality test recorded successfully!",
        severity: "success",
      });
      reset({
        batchId: "",
        fat: "",
        snf: "",
        temperature: "",
        testDate: getLocalDate(),
        testTime: getLocalTime(),
        remarks: "",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to record quality test"),
        severity: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteQualityTest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["quality-tests"] });
      setDeleteTarget(null);
      setSnackbar({
        open: true,
        message: "Quality test record deleted.",
        severity: "info",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to delete quality test record"),
        severity: "error",
      });
    },
  });

  const onSubmit = (formData) => {
    createMutation.mutate(formData);
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, color: BRAND.ink, mb: 0.5, fontSize: "26px", letterSpacing: "-0.02em" }}
        >
          Quality Testing
        </Typography>
        <Typography sx={{ fontSize: "13px", color: "#6B7280" }}>
          Record quality parameters for received milk batches.
        </Typography>
      </Box>

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {availableBatchesError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(
            availableBatchesErrorDetails,
            "Could not load batches ready for quality testing."
          )}
        </Alert>
      )}

      {/* Form Card: Milk Quality Test */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}>
          <IconBadge icon={<ScienceOutlinedIcon />} size={34} />
          <Typography sx={{ fontSize: "17px", fontWeight: 700, color: BRAND.ink }}>
            Milk Quality Test
          </Typography>
        </Box>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2.5}>
            {/* Row 1: Milk Batch ID */}
            <Grid size={{ xs: 12 }}>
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
                            Select a received batch...
                          </Typography>
                        )
                      }
                    >
                      {availableBatches.length === 0 && (
                        <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                          No batches are waiting for a quality test
                        </MenuItem>
                      )}
                      {availableBatches.map((batch) => (
                        <MenuItem key={batch.batchId} value={batch.batchId} sx={{ fontSize: "13px" }}>
                          {batch.batchId}
                          {batch.milkType ? ` · ${batch.milkType}` : ""}
                          {Number.isFinite(batch.quantity) ? ` · ${batch.quantity.toLocaleString()} L` : ""}
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.batchId && <FormHelperText>{errors.batchId.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Row 2: Fat, SNF, Temperature */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Fat (%)</Typography>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 3.80"
                slotProps={{ htmlInput: { step: "0.01" }, input: unitAdornment("%") }}
                {...register("fat", {
                  required: "Fat percentage is required",
                  min: { value: 0.1, message: "Min fat is 0.1%" },
                  max: { value: 15, message: "Max fat is 15%" },
                })}
                error={Boolean(errors.fat)}
                helperText={errors.fat?.message}
                sx={numberInputSx}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>SNF (%)</Typography>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 8.50"
                slotProps={{ htmlInput: { step: "0.01" }, input: unitAdornment("%") }}
                {...register("snf", {
                  required: "SNF percentage is required",
                  min: { value: 5, message: "Min SNF is 5%" },
                  max: { value: 15, message: "Max SNF is 15%" },
                })}
                error={Boolean(errors.snf)}
                helperText={errors.snf?.message}
                sx={numberInputSx}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Temperature (°C)</Typography>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 6.0"
                slotProps={{ htmlInput: { step: "0.1" }, input: unitAdornment("°C") }}
                {...register("temperature", {
                  required: "Temperature is required",
                  min: { value: 0, message: "Min temperature is 0°C" },
                  max: { value: 30, message: "Max temperature is 30°C" },
                })}
                error={Boolean(errors.temperature)}
                helperText={errors.temperature?.message}
                sx={numberInputSx}
              />
            </Grid>

            {/* Row 3: Test Date & Time */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Test Date</Typography>
              <FormDatePicker
                control={control}
                name="testDate"
                rules={{ required: "Test Date is required" }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Test Time</Typography>
              <FormTimePicker
                control={control}
                name="testTime"
                rules={{ required: "Test Time is required" }}
              />
            </Grid>

            {/* Row 4: Remarks */}
            <Grid size={{ xs: 12 }}>
              <Typography sx={labelSx}>Remarks</Typography>
              <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                sx={{ "& textarea": { fontSize: "13px" } }}
                placeholder={DEFAULT_REMARKS}
                {...register("remarks")}
              />
            </Grid>
          </Grid>

          {/* Form Footer */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              justifyContent: "space-between",
              alignItems: "center",
              mt: 3,
              pt: 2,
              borderTop: "1px solid #EEF0F2",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "#475569" }}>
              <InfoOutlinedIcon sx={{ fontSize: 18, color: BRAND.main }} />
              <Typography sx={{ fontSize: "12px" }}>
                Select a Milk Batch ID from received batches.
              </Typography>
            </Box>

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
              Save Test Result
            </Button>
          </Box>
        </form>
      </Paper>

      {/* Table Card: Recent Quality Test Records */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Recent Quality Test Records"
          subtitle={`Latest tests · showing ${visibleTests.length} of ${filteredTests.length}`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setVisibleCount(PAGE_SIZE);
            }}
          />
          <DateFilter
            value={dateFilter}
            onChange={(value) => {
              setDateFilter(value);
              setVisibleCount(PAGE_SIZE);
            }}
          />
        </FilterToolbar>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...headCellSx, pl: 3 }}>Date</TableCell>
                <TableCell sx={headCellSx}>Batch ID</TableCell>
                <TableCell align="right" sx={headCellSx}>Fat %</TableCell>
                <TableCell align="right" sx={headCellSx}>SNF %</TableCell>
                <TableCell align="right" sx={headCellSx}>Temperature</TableCell>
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
              ) : visibleTests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5, color: BRAND.muted }}>
                    {tests.length === 0
                      ? "No quality tests recorded yet."
                      : "No tests match your filters."}
                  </TableCell>
                </TableRow>
              ) : (
                visibleTests.map((row) => (
                  <TableRow key={getRowId(row)} hover>
                    <TableCell sx={{ ...bodyCellSx, pl: 3 }}>
                      {formatDisplayDate(row.testDate)}
                    </TableCell>
                    <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.03em" }}>
                      {row.batchId}
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {fmt(row.fat, 2)}
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {fmt(row.snf, 2)}
                    </TableCell>
                    <TableCell align="right" sx={bodyCellSx}>
                      <TemperaturePill value={row.temperature} />
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                      <RowActions
                        onView={() => setSelectedRecord(row)}
                        onDelete={canDeleteTests ? () => setDeleteTarget(row) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredTests.length - visibleTests.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more test records"
        />

        <Box sx={{ px: 3, pb: 1.5, pt: filteredTests.length > visibleTests.length ? 0 : 2 }}>
          <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>
            Fat and SNF in % · Temperature is measured during the quality test.
          </Typography>
        </Box>
      </Paper>

      {/* Details Modal */}
      {selectedRecord && (
        <DetailDialogShell
          open
          onClose={() => setSelectedRecord(null)}
          title="Quality Test Record Details"
          icon={<ScienceOutlinedIcon />}
        >
          <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
            <StatTile label="Fat (%)" value={fmt(selectedRecord.fat, 2)} />
            <StatTile label="SNF (%)" value={fmt(selectedRecord.snf, 2)} />
            <StatTile
              label="Temperature (°C)"
              value={`${fmt(selectedRecord.temperature, 1)} °C`}
              highlight
            />
          </Box>
          <InfoGrid
            columns={3}
            items={[
              { label: "Batch ID", value: selectedRecord.batchId || "-" },
              { label: "Test Date", value: formatDisplayDate(selectedRecord.testDate) },
              { label: "Test Time", value: formatDisplayTime(selectedRecord.testTime) },
            ]}
          />
          {selectedRecord.remarks && (
            <Box sx={{ p: 1.75, border: `1px solid ${BRAND.border}`, borderRadius: "10px" }}>
              <FieldLabel>Remarks</FieldLabel>
              <Typography sx={{ fontSize: "13px", color: BRAND.ink }}>
                {selectedRecord.remarks}
              </Typography>
            </Box>
          )}
        </DetailDialogShell>
      )}

      {/* Delete Confirmation */}
      {canDeleteTests && (
        <DeleteConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(getRowId(deleteTarget))}
          loading={deleteMutation.isPending}
          details={
            deleteTarget && [
              { label: "Batch ID", value: deleteTarget.batchId },
              { label: "Test date", value: formatDisplayDate(deleteTarget.testDate) },
              {
                label: "Fat · SNF · Temperature",
                value: `${fmt(deleteTarget.fat, 2)}% · ${fmt(deleteTarget.snf, 2)}% · ${fmt(
                  deleteTarget.temperature,
                  1
                )} °C`,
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
