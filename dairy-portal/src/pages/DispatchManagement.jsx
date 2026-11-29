import { useState, useMemo } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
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

import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";

import LockedField from "../components/common/LockedField";
import ContractNotice from "../components/common/ContractNotice";
import DeleteConfirmDialog from "../components/common/DeleteConfirmDialog";
import FormDateTimePicker from "../components/common/FormDateTimePicker";
import useAuth from "../context/useAuth";
import { canDeleteOperationalRecords } from "../auth/roleAccess";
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
  InfoNote,
  FormFooter,
  SubmitButton,
  StatTile,
  InfoGrid,
  DetailDialogShell,
  RowActions,
  SearchBox,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getDispatches,
  getAvailableProductsForDispatch,
  createDispatch,
  deleteDispatch,
} from "../services/dispatchService";
import { getLocalDateTime, formatDisplayDateTime } from "../utils/dateTime";
import { getErrorMessage } from "../utils/errorMessage";

const CHANNELS = [
  { value: "Retail", icon: <StorefrontOutlinedIcon sx={{ fontSize: 16 }} />, tone: "blue" },
  { value: "Wholesale", icon: <WarehouseOutlinedIcon sx={{ fontSize: 16 }} />, tone: "indigo" },
  { value: "Distributor", icon: <LocalShippingOutlinedIcon sx={{ fontSize: 16 }} />, tone: "amber" },
];
const channelTone = (channel) => CHANNELS.find((c) => c.value === channel)?.tone || "slate";
const PAGE_SIZE = 10;

const getRowId = (row) => row.id || row.dispatchId;

// Local calendar day of a dispatch ("YYYY-MM-DD"), matching the date shown in the table.
const dispatchDateKey = (row) => {
  const date = dayjs(row.dispatchDate || row.createdAt);
  return date.isValid() ? date.format("YYYY-MM-DD") : "";
};

const fmtQty = (value, unit) => {
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString()}${unit ? ` ${unit}` : ""}` : "-";
};

export default function DispatchManagement() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDeleteDispatches = canDeleteOperationalRecords(user?.role);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [channelFilter, setChannelFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const {
    data: dispatchesQueryData,
    isLoading,
    isError: dispatchesQueryFailed,
    error: dispatchesQueryError,
  } = useQuery({
    queryKey: ["dispatches"],
    queryFn: getDispatches,
  });

  const { data: availableProducts = [] } = useQuery({
    queryKey: ["dispatch-available-products"],
    queryFn: getAvailableProductsForDispatch,
  });

  const dispatches = useMemo(() => dispatchesQueryData?.data || [], [dispatchesQueryData]);
  const backendPersisted = dispatchesQueryData?.backendPersisted ?? false;
  const contractNotice = dispatchesQueryData?.contractNotice;

  const filteredDispatches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return dispatches.filter(
      (d) =>
        (!channelFilter || d.channel === channelFilter) &&
        (!productFilter || d.product === productFilter) &&
        (!dateFilter || dispatchDateKey(d) === dateFilter) &&
        (!term ||
          String(d.dispatchId || "").toLowerCase().includes(term) ||
          String(d.customer || "").toLowerCase().includes(term))
    );
  }, [dispatches, channelFilter, productFilter, dateFilter, search]);
  const visibleDispatches = filteredDispatches.slice(0, visibleCount);
  const resetPaging = () => setVisibleCount(PAGE_SIZE);

  // Options come from the recorded dispatches so new products / channels appear automatically.
  const productOptions = useMemo(
    () => [...new Set(dispatches.map((d) => d.product).filter(Boolean))].sort(),
    [dispatches]
  );
  const channelOptions = useMemo(
    () => [...new Set(dispatches.map((d) => d.channel).filter(Boolean))].sort(),
    [dispatches]
  );
  const activeFilterCount = [productFilter, channelFilter, dateFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setProductFilter("");
    setChannelFilter("");
    setDateFilter("");
    setSearch("");
    resetPaging();
  };

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      product: "",
      quantity: "100",
      unit: "L",
      customer: "FreshMart Stores",
      channel: "Retail",
      dispatchDateTime: getLocalDateTime(),
    },
  });

  const watchedProduct = useWatch({ control, name: "product", defaultValue: "" });
  const watchedUnit = useWatch({ control, name: "unit", defaultValue: "L" });

  const selectedProductInfo = useMemo(
    () => availableProducts.find((p) => p.product === watchedProduct),
    [watchedProduct, availableProducts]
  );

  const createMutation = useMutation({
    mutationFn: createDispatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dispatches"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["dispatch-available-products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      setSnackbar({
        open: true,
        message: "Dispatch order created successfully!",
        severity: "success",
      });
      reset({
        product: "",
        quantity: "",
        unit: "L",
        customer: "",
        channel: "Retail",
        dispatchDateTime: getLocalDateTime(),
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to create dispatch"),
        severity: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDispatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dispatches"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["dispatch-available-products"] });
      setDeleteTarget(null);
      setSnackbar({
        open: true,
        message: "Dispatch record deleted.",
        severity: "info",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to delete dispatch"),
        severity: "error",
      });
    },
  });

  const onSubmit = (formData) => {
    createMutation.mutate({
      ...formData,
      processingBatchId: selectedProductInfo?.processingBatch,
    });
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="Dispatch Management"
        subtitle="Manage finished product dispatches and record sales revenue."
      />

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {dispatchesQueryFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(dispatchesQueryError, "Could not load dispatches.")}
        </Alert>
      )}

      {/* Form Card: Create Dispatch */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <CardHeader icon={<LocalShippingOutlinedIcon />} title="Create Dispatch" />

        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2.5}>
            {/* Row 1: Product & Dispatch ID */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Product</Typography>
              <Controller
                name="product"
                control={control}
                rules={{ required: "Product is required" }}
                render={({ field }) => (
                  <FormControl fullWidth size="small" error={Boolean(errors.product)}>
                    <Select
                      {...field}
                      displayEmpty
                      onChange={(e) => {
                        field.onChange(e);
                        const p = availableProducts.find((it) => it.product === e.target.value);
                        if (p?.unit) setValue("unit", p.unit);
                      }}
                      sx={{ fontSize: "13px" }}
                      renderValue={(value) =>
                        value ? (
                          <Typography component="span" sx={{ fontSize: "13px", fontWeight: 500 }}>
                            {value}
                          </Typography>
                        ) : (
                          <Typography component="span" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                            Select a finished product...
                          </Typography>
                        )
                      }
                    >
                      {availableProducts.length === 0 && (
                        <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                          No finished products are in stock
                        </MenuItem>
                      )}
                      {availableProducts.map((p) => (
                        <MenuItem key={p.product} value={p.product} sx={{ fontSize: "13px" }}>
                          {p.product} · {fmtQty(p.availableQuantity ?? 0, p.unit)} available
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.product && <FormHelperText>{errors.product.message}</FormHelperText>}
                  </FormControl>
                )}
              />
              {selectedProductInfo && (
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
                    IN STOCK
                  </Typography>
                  <Typography sx={{ fontSize: "12px", fontWeight: 700, color: BRAND.main }}>
                    {fmtQty(selectedProductInfo.availableQuantity ?? 0, selectedProductInfo.unit)}
                  </Typography>
                </Box>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField label="Dispatch ID" bottomNote="Assigned automatically on creation" />
            </Grid>

            {/* Row 2: Quantity & Customer */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Quantity</Typography>
              <input type="hidden" {...register("unit")} />
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 100"
                slotProps={{
                  htmlInput: { step: "any" },
                  input: { endAdornment: <UnitAdornment unit={watchedUnit || "-"} /> },
                }}
                {...register("quantity", {
                  required: "Quantity is required",
                  min: { value: 1, message: "Must be greater than 0" },
                })}
                error={Boolean(errors.quantity)}
                helperText={errors.quantity?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Customer / Buyer</Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="e.g. FreshMart Stores"
                {...register("customer", { required: "Customer name is required" })}
                error={Boolean(errors.customer)}
                helperText={errors.customer?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            {/* Row 3: Channel & Date/Time */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Channel</Typography>
              <Controller
                name="channel"
                control={control}
                rules={{ required: "Channel is required" }}
                render={({ field }) => (
                  <OptionTiles options={CHANNELS} value={field.value} onChange={field.onChange} />
                )}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Dispatch Date & Time</Typography>
              <FormDateTimePicker
                control={control}
                name="dispatchDateTime"
                rules={{ required: "Date & Time is required" }}
              />
            </Grid>

            {selectedProductInfo?.processingBatch && (
              <Grid size={{ xs: 12 }}>
                <InfoNote>
                  Processing batch <strong>{selectedProductInfo.processingBatch}</strong> will be linked
                  to this dispatch for traceability.
                </InfoNote>
              </Grid>
            )}
          </Grid>

          <FormFooter note="Creating a dispatch deducts stock from Finished Goods Inventory and keeps the Processing Batch ID for traceability.">
            <SubmitButton pending={createMutation.isPending}>Create Dispatch</SubmitButton>
          </FormFooter>
        </form>
      </Paper>

      {/* Table Card: Recent Dispatches */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Recent Dispatches"
          subtitle={`Latest dispatches · showing ${visibleDispatches.length} of ${filteredDispatches.length}`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            placeholder="Search ID or customer"
            onChange={(value) => {
              setSearch(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Product"
            allLabel="All products"
            options={productOptions}
            value={productFilter}
            onChange={(value) => {
              setProductFilter(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Channel"
            allLabel="All channels"
            options={channelOptions}
            value={channelFilter}
            onChange={(value) => {
              setChannelFilter(value);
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
                <TableCell sx={{ ...headCellSx, pl: 3 }}>Date & Time</TableCell>
                <TableCell sx={headCellSx}>Dispatch ID</TableCell>
                <TableCell sx={headCellSx}>Product</TableCell>
                <TableCell align="right" sx={headCellSx}>Quantity</TableCell>
                <TableCell sx={headCellSx}>Channel</TableCell>
                <TableCell sx={headCellSx}>Customer</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableStateRow
                colSpan={7}
                loading={isLoading}
                empty={visibleDispatches.length === 0}
                message={
                  dispatches.length === 0
                    ? "No dispatches recorded yet."
                    : "No dispatches match your filters."
                }
              />
              {!isLoading &&
                visibleDispatches.map((row) => (
                  <TableRow key={getRowId(row)} hover>
                    <TableCell sx={{ ...bodyCellSx, pl: 3, whiteSpace: "nowrap" }}>
                      {formatDisplayDateTime(row.dateTime)}
                    </TableCell>
                    <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.03em" }}>
                      {row.dispatchId}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>{row.product}</TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {fmtQty(row.quantity, row.unit)}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <StatusPill label={row.channel || "-"} tone={channelTone(row.channel)} />
                    </TableCell>
                    <TableCell sx={{ ...bodyCellSx, color: "#475569" }}>{row.customer}</TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                      <RowActions
                        onView={() => setSelectedRecord(row)}
                        onDelete={canDeleteDispatches ? () => setDeleteTarget(row) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredDispatches.length - visibleDispatches.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more dispatches"
        />

        <Box sx={{ px: 3, pb: 1.5, pt: filteredDispatches.length > visibleDispatches.length ? 0 : 2 }}>
          <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>
            Quantities use each product's inventory unit.
          </Typography>
        </Box>
      </Paper>

      {/* Details Modal */}
      {selectedRecord && (
        <DetailDialogShell
          open
          onClose={() => setSelectedRecord(null)}
          title="Dispatch Order Details"
          icon={<LocalShippingOutlinedIcon />}
        >
          <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
            <StatTile label="Product" value={selectedRecord.product || "-"} />
            <StatTile
              label="Quantity"
              value={fmtQty(selectedRecord.quantity, selectedRecord.unit)}
              highlight
            />
            <StatTile
              label="Channel"
              value={
                <StatusPill
                  label={selectedRecord.channel || "-"}
                  tone={channelTone(selectedRecord.channel)}
                />
              }
            />
          </Box>
          <InfoGrid
            items={[
              { label: "Dispatch ID", value: selectedRecord.dispatchId || "-" },
              {
                label: "Processing Batch",
                value: selectedRecord.processingBatchId || selectedRecord.processingBatch || "-",
              },
              { label: "Customer", value: selectedRecord.customer || "-" },
              { label: "Date & Time", value: formatDisplayDateTime(selectedRecord.dateTime) },
            ]}
          />
        </DetailDialogShell>
      )}

      {/* Delete Confirmation */}
      {canDeleteDispatches && (
        <DeleteConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(getRowId(deleteTarget))}
          loading={deleteMutation.isPending}
          details={
            deleteTarget && [
              { label: "Dispatch ID", value: deleteTarget.dispatchId },
              { label: "Date & Time", value: formatDisplayDateTime(deleteTarget.dateTime) },
              {
                label: "Product · Quantity",
                value: `${deleteTarget.product || "-"} · ${fmtQty(deleteTarget.quantity, deleteTarget.unit)}`,
              },
              { label: "Customer", value: deleteTarget.customer || "-" },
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
