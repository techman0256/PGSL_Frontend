import { useMemo, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import {
  Box,
  Paper,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Dialog,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  TextField,
  MenuItem,
  Select,
  FormControl,
  FormHelperText,
  Snackbar,
  Alert,
} from "@mui/material";

import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import ContractNotice from "../components/common/ContractNotice";
import SegmentedToggle from "../components/common/SegmentedToggle";
import { BRAND, labelSx, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  PageHeader,
  TableHeader,
  TableStateRow,
  FilterSelect,
  FilterToolbar,
  OptionTiles,
  StatusPill,
  UnitAdornment,
  InfoNote,
  SubmitButton,
  IconBadge,
  FieldLabel,
  StatTile,
  InfoGrid,
  DetailDialogShell,
  RowActions,
  SearchBox,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getInventory,
  addRawMaterial,
  addFinishedProduct,
} from "../services/inventoryService";
import { getErrorMessage } from "../utils/errorMessage";
import { formatDisplayDateTime } from "../utils/dateTime";

const TAB_OPTIONS = [
  { value: "finished", label: "Finished Products" },
  { value: "raw", label: "Raw Materials" },
];
const PRODUCT_UNITS = ["L", "Kg", "Units"];
const MATERIAL_UNITS = ["Kg", "g", "L", "pcs"];
const MATERIAL_MODES = [
  { value: "restock", label: "Re-stock existing" },
  { value: "new", label: "Add new material" },
];
const PAGE_SIZE = 10;

const fmtQty = (value, unit) => {
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString()}${unit ? ` ${unit}` : ""}` : "-";
};

const isLowStock = (row) => row.stockLevel === "Low Stock";

// Finished products filter on main / by-product; raw materials on their stock level (from the data).
const rowCategory = (tab, row) =>
  tab === "finished" ? (row.isByProduct ? "By-product" : "Main product") : row.stockLevel;
const itemLabel = (item) =>
  typeof item === "string" ? item : item?.material || item?.name || item?.product || "";

function KpiCard({ icon, tone, label, value, unit, note }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: "12px", height: "100%", boxSizing: "border-box" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <IconBadge icon={icon} size={40} tone={tone} />
        <Box sx={{ minWidth: 0 }}>
          <FieldLabel>{label}</FieldLabel>
          <Typography sx={{ fontSize: "24px", fontWeight: 700, color: BRAND.ink, lineHeight: 1.1 }}>
            {value}{" "}
            <Typography component="span" sx={{ fontSize: "13px", fontWeight: 500, color: BRAND.muted }}>
              {unit}
            </Typography>
          </Typography>
        </Box>
      </Box>
      {note && (
        <Typography sx={{ fontSize: "12px", color: BRAND.muted, mt: 1.25 }} noWrap title={note}>
          {note}
        </Typography>
      )}
    </Paper>
  );
}

export default function InventoryManagement() {
  const queryClient = useQueryClient();

  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.state?.tab === "raw" ? "raw" : "finished"
  );
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const {
    data: inventoryQueryData,
    isLoading,
    isError: inventoryQueryFailed,
    error: inventoryQueryError,
  } = useQuery({
    queryKey: ["inventory"],
    queryFn: getInventory,
  });

  const backendPersisted = inventoryQueryData?.backendPersisted ?? false;
  const contractNotice = inventoryQueryData?.contractNotice;

  const finishedProducts = useMemo(
    () => inventoryQueryData?.data?.finishedProducts || [],
    [inventoryQueryData]
  );
  const rawMaterials = useMemo(
    () => inventoryQueryData?.data?.rawMaterials || [],
    [inventoryQueryData]
  );
  const summary = inventoryQueryData?.data?.summary || {
    totalFinishedProducts: finishedProducts.length,
    totalRawMaterials: rawMaterials.length,
    lowStockCount: rawMaterials.filter(isLowStock).length,
  };
  const lowStockNames = (summary.lowStockItems || []).map(itemLabel).filter(Boolean);

  const categoryOptions = useMemo(() => {
    const rows = activeTab === "finished" ? finishedProducts : rawMaterials;
    return [...new Set(rows.map((row) => rowCategory(activeTab, row)).filter(Boolean))].sort();
  }, [activeTab, finishedProducts, rawMaterials]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const rows = activeTab === "finished" ? finishedProducts : rawMaterials;
    return rows.filter(
      (r) =>
        (!categoryFilter || rowCategory(activeTab, r) === categoryFilter) &&
        (!term ||
          String((activeTab === "finished" ? r.product : r.material) || "").toLowerCase().includes(term))
    );
  }, [activeTab, finishedProducts, rawMaterials, search, categoryFilter]);
  const visibleRows = filteredRows.slice(0, visibleCount);

  const activeFilterCount = [categoryFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setCategoryFilter("");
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
      material: "",
      materialId: "",
      mode: "restock",
      product: "",
      quantity: "",
      unit: "Kg",
      minThreshold: "5",
    },
  });

  const watchedMaterialMode = useWatch({ control, name: "mode", defaultValue: "restock" });
  const selectedMaterialId = useWatch({ control, name: "materialId", defaultValue: "" });
  const watchedUnit = useWatch({ control, name: "unit", defaultValue: "Kg" });
  const selectedMaterial = rawMaterials.find((material) => material._id === selectedMaterialId);

  const onMutationSuccess = (message) => {
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
    queryClient.invalidateQueries({ queryKey: ["inventory-raw-materials"] });
    queryClient.invalidateQueries({ queryKey: ["inventory-finished-products"] });
    setAddModalOpen(false);
    reset();
    setSnackbar({ open: true, message, severity: "success" });
  };

  const addMaterialMutation = useMutation({
    mutationFn: addRawMaterial,
    onSuccess: () => onMutationSuccess("Raw material added / restocked successfully!"),
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to add raw material"),
        severity: "error",
      });
    },
  });

  const addProductMutation = useMutation({
    mutationFn: addFinishedProduct,
    onSuccess: () => onMutationSuccess("Finished product added successfully!"),
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to add finished product"),
        severity: "error",
      });
    },
  });

  const isSaving = addMaterialMutation.isPending || addProductMutation.isPending;

  const openAddDialog = () => {
    reset({
      material: "",
      materialId: "",
      mode: activeTab === "raw" ? "restock" : "new",
      product: "",
      quantity: "",
      unit: activeTab === "raw" ? "Kg" : "L",
      minThreshold: "5",
    });
    setAddModalOpen(true);
  };

  const onAddSubmit = (formData) => {
    if (activeTab === "finished") {
      addProductMutation.mutate(formData);
      return;
    }

    addMaterialMutation.mutate({
      ...formData,
      mode: watchedMaterialMode,
      material: watchedMaterialMode === "restock" ? selectedMaterial?.material : formData.material,
      materialId: selectedMaterialId,
    });
  };

  const isFinished = activeTab === "finished";
  const isRestock = !isFinished && watchedMaterialMode === "restock";
  const quantityUnit = isRestock ? selectedMaterial?.unit || "-" : watchedUnit;
  const colSpan = isFinished ? 4 : 5;

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="Inventory Management"
        subtitle="Automatically track finished products and raw materials used in processing."
      />

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {inventoryQueryFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(inventoryQueryError, "Could not load inventory.")}
        </Alert>
      )}

      {/* KPI cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <KpiCard
            icon={<Inventory2OutlinedIcon />}
            label="Finished Products"
            value={summary.totalFinishedProducts}
            unit="product types"
            note={
              summary.mainProductCount != null
                ? `${summary.mainProductCount} main products · ${summary.byProductCount ?? 0} by-products`
                : "Including by-products"
            }
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <KpiCard
            icon={<LayersOutlinedIcon />}
            tone="indigo"
            label="Raw Materials"
            value={summary.totalRawMaterials}
            unit="material types"
            note="Ingredients and packaging in inventory"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <KpiCard
            icon={<WarningAmberOutlinedIcon />}
            tone={summary.lowStockCount > 0 ? "amber" : "green"}
            label="Low Stock Items"
            value={summary.lowStockCount}
            unit="materials"
            note={lowStockNames.length > 0 ? lowStockNames.join(", ") : "All materials are above threshold"}
          />
        </Grid>
      </Grid>

      {/* Table Card: Current Inventory */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Current Inventory"
          subtitle={
            isFinished
              ? `${finishedProducts.length} product types · including by-products · showing ${visibleRows.length} of ${filteredRows.length}`
              : `${rawMaterials.length} material types · showing ${visibleRows.length} of ${filteredRows.length}`
          }
        >
          <SegmentedToggle
            options={TAB_OPTIONS}
            value={activeTab}
            size="small"
            onChange={(value) => {
              setActiveTab(value);
              clearFilters();
            }}
          />
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={openAddDialog}
            sx={{ fontSize: "13px", borderRadius: "8px", height: 36 }}
          >
            {isFinished ? "Add Product" : "Add Material"}
          </Button>
        </TableHeader>
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            placeholder={isFinished ? "Search product" : "Search material"}
            onChange={(value) => {
              setSearch(value);
              setVisibleCount(PAGE_SIZE);
            }}
          />
          <FilterSelect
            label={isFinished ? "Type" : "Stock"}
            allLabel={isFinished ? "All types" : "Any level"}
            options={categoryOptions}
            value={categoryFilter}
            onChange={(value) => {
              setCategoryFilter(value);
              setVisibleCount(PAGE_SIZE);
            }}
          />
        </FilterToolbar>

        <Box sx={{ px: 3, pb: 2 }}>
          <InfoNote>
            {isFinished
              ? "Finished products and by-products are automatically added when a processing batch is completed."
              : "Raw materials used during processing are automatically deducted from raw-material inventory."}
          </InfoNote>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              {isFinished ? (
                <TableRow>
                  <TableCell sx={{ ...headCellSx, pl: 3 }}>Product</TableCell>
                  <TableCell align="right" sx={headCellSx}>Quantity</TableCell>
                  <TableCell sx={headCellSx}>Last Updated</TableCell>
                  <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
                </TableRow>
              ) : (
                <TableRow>
                  <TableCell sx={{ ...headCellSx, pl: 3 }}>Material</TableCell>
                  <TableCell align="right" sx={headCellSx}>Available</TableCell>
                  <TableCell sx={headCellSx}>Last Used</TableCell>
                  <TableCell sx={headCellSx}>Stock Level</TableCell>
                  <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
                </TableRow>
              )}
            </TableHead>
            <TableBody>
              <TableStateRow
                colSpan={colSpan}
                loading={isLoading}
                empty={visibleRows.length === 0}
                message={
                  search
                    ? "No items match your search."
                    : isFinished
                      ? "No finished products in inventory yet."
                      : "No raw materials in inventory yet."
                }
              />
              {!isLoading &&
                visibleRows.map((row) =>
                  isFinished ? (
                    <TableRow key={row._id || row.id || `${row.product}-${row.unit}`} hover>
                      <TableCell sx={{ ...bodyCellSx, pl: 3, fontWeight: 700 }}>
                        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
                          {row.product}
                          {row.isByProduct && <StatusPill label="By-product" tone="slate" />}
                        </Box>
                      </TableCell>
                      <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                        {fmtQty(row.quantity, row.unit)}
                      </TableCell>
                      <TableCell sx={{ ...bodyCellSx, color: "#475569" }}>
                        {formatDisplayDateTime(row.lastUpdated)}
                      </TableCell>
                      <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                        <RowActions onView={() => setSelectedRecord(row)} />
                      </TableCell>
                    </TableRow>
                  ) : (
                    <TableRow key={row._id || row.id || row.material} hover>
                      <TableCell sx={{ ...bodyCellSx, pl: 3, fontWeight: 700 }}>{row.material}</TableCell>
                      <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                        {fmtQty(row.availableQuantity, row.unit)}
                      </TableCell>
                      <TableCell sx={{ ...bodyCellSx, color: "#475569" }}>
                        {formatDisplayDateTime(row.lastUsed)}
                      </TableCell>
                      <TableCell sx={bodyCellSx}>
                        <StatusPill
                          label={row.stockLevel || "-"}
                          tone={isLowStock(row) ? "amber" : "green"}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                        <RowActions onView={() => setSelectedRecord(row)} />
                      </TableCell>
                    </TableRow>
                  )
                )}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredRows.length - visibleRows.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label={isFinished ? "Load more products" : "Load more materials"}
        />

        <Box sx={{ px: 3, pb: 1.5, pt: filteredRows.length > visibleRows.length ? 0 : 2 }}>
          <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>
            {isFinished
              ? "Finished products are combined by product and unit after processing."
              : "Low Stock indicates materials below their minimum stock level · Packaging counted in pieces."}
          </Typography>
        </Box>
      </Paper>

      {/* Add / Restock dialog */}
      <Dialog open={addModalOpen} onClose={isSaving ? undefined : () => setAddModalOpen(false)} maxWidth="sm" fullWidth>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, py: 2 }}>
          <IconBadge icon={<AddRoundedIcon />} size={36} />
          <Typography sx={{ flex: 1, fontSize: "16px", fontWeight: 700, color: BRAND.ink }}>
            {isFinished ? "Add Finished Product" : "Add / Restock Raw Material"}
          </Typography>
          <IconButton
            onClick={() => setAddModalOpen(false)}
            disabled={isSaving}
            aria-label="Close"
            size="small"
            sx={{ border: `1px solid ${BRAND.border}`, color: BRAND.ink }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
        <Divider />
        <form onSubmit={handleSubmit(onAddSubmit)}>
          <DialogContent sx={{ px: 3, py: 2.5 }}>
            <Grid container spacing={2}>
              {isFinished ? (
                <>
                  <Grid size={{ xs: 12 }}>
                    <Typography sx={labelSx}>Product Name</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="e.g. Flavoured Milk"
                      {...register("product", { required: "Product name is required" })}
                      error={Boolean(errors.product)}
                      helperText={errors.product?.message}
                      sx={{ "& input": { fontSize: "13px" } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Typography sx={labelSx}>Unit</Typography>
                    <Controller
                      name="unit"
                      control={control}
                      render={({ field }) => (
                        <OptionTiles options={PRODUCT_UNITS} value={field.value} onChange={field.onChange} />
                      )}
                    />
                  </Grid>
                </>
              ) : (
                <>
                  <Grid size={{ xs: 12 }}>
                    <Typography sx={labelSx}>Action</Typography>
                    <Controller
                      name="mode"
                      control={control}
                      render={({ field }) => (
                        <OptionTiles options={MATERIAL_MODES} value={field.value} onChange={field.onChange} />
                      )}
                    />
                  </Grid>
                  {isRestock ? (
                    <Grid size={{ xs: 12 }}>
                      <Typography sx={labelSx}>Material</Typography>
                      <Controller
                        name="materialId"
                        control={control}
                        rules={{ required: "Material is required" }}
                        render={({ field }) => (
                          <FormControl fullWidth size="small" error={Boolean(errors.materialId)}>
                            <Select
                              {...field}
                              displayEmpty
                              sx={{ fontSize: "13px" }}
                              renderValue={(value) => {
                                const m = rawMaterials.find((item) => item._id === value);
                                return m ? (
                                  <Typography component="span" sx={{ fontSize: "13px", fontWeight: 500 }}>
                                    {m.material}
                                  </Typography>
                                ) : (
                                  <Typography component="span" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                                    Select a material...
                                  </Typography>
                                );
                              }}
                            >
                              {rawMaterials.map((material) => (
                                <MenuItem key={material._id} value={material._id} sx={{ fontSize: "13px" }}>
                                  {material.material} · {fmtQty(material.availableQuantity, material.unit)} available
                                </MenuItem>
                              ))}
                            </Select>
                            {errors.materialId && <FormHelperText>{errors.materialId.message}</FormHelperText>}
                          </FormControl>
                        )}
                      />
                    </Grid>
                  ) : (
                    <>
                      <Grid size={{ xs: 12 }}>
                        <Typography sx={labelSx}>Material Name</Typography>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="e.g. Citric Acid"
                          {...register("material", { required: "Material name is required" })}
                          error={Boolean(errors.material)}
                          helperText={errors.material?.message}
                          sx={{ "& input": { fontSize: "13px" } }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 7 }}>
                        <Typography sx={labelSx}>Unit</Typography>
                        <Controller
                          name="unit"
                          control={control}
                          render={({ field }) => (
                            <OptionTiles options={MATERIAL_UNITS} value={field.value} onChange={field.onChange} />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 5 }}>
                        <Typography sx={labelSx}>Low-stock alert</Typography>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          slotProps={{ input: { endAdornment: <UnitAdornment unit={watchedUnit} /> } }}
                          {...register("minThreshold", {
                            required: "Threshold is required",
                            min: { value: 0, message: "Threshold cannot be negative" },
                          })}
                          error={Boolean(errors.minThreshold)}
                          helperText={errors.minThreshold?.message}
                          sx={{ "& input": { fontSize: "13px" } }}
                        />
                      </Grid>
                    </>
                  )}
                </>
              )}

              <Grid size={{ xs: 12 }}>
                <Typography sx={labelSx}>{isRestock ? "Quantity to add" : "Starting Quantity"}</Typography>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="e.g. 25"
                  type="number"
                  slotProps={{
                    htmlInput: { step: "0.01", min: 0 },
                    input: { endAdornment: <UnitAdornment unit={quantityUnit} /> },
                  }}
                  {...register("quantity", {
                    required: "Quantity is required",
                    min: { value: 0, message: "Quantity cannot be negative" },
                  })}
                  error={Boolean(errors.quantity)}
                  helperText={errors.quantity?.message}
                  sx={{ "& input": { fontSize: "13px" } }}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <Divider />
          <DialogActions sx={{ px: 3, py: 1.5, gap: 1 }}>
            <Button
              onClick={() => setAddModalOpen(false)}
              disabled={isSaving}
              variant="outlined"
              sx={{ color: BRAND.ink, fontSize: "13px", px: 2.5, borderRadius: "8px" }}
            >
              Cancel
            </Button>
            <SubmitButton pending={isSaving}>
              {isFinished ? "Add Product" : isRestock ? "Re-stock Material" : "Add Material"}
            </SubmitButton>
          </DialogActions>
        </form>
      </Dialog>

      {/* Details Modal */}
      {selectedRecord && (
        <DetailDialogShell
          open
          onClose={() => setSelectedRecord(null)}
          title={selectedRecord.material ? "Raw Material Details" : "Finished Product Details"}
          icon={selectedRecord.material ? <LayersOutlinedIcon /> : <Inventory2OutlinedIcon />}
        >
          {selectedRecord.material ? (
            <>
              <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
                <StatTile label="Material" value={selectedRecord.material} />
                <StatTile
                  label="Available"
                  value={fmtQty(selectedRecord.availableQuantity, selectedRecord.unit)}
                  highlight
                />
                <StatTile
                  label="Stock Level"
                  value={
                    <StatusPill
                      label={selectedRecord.stockLevel || "-"}
                      tone={isLowStock(selectedRecord) ? "amber" : "green"}
                    />
                  }
                />
              </Box>
              <InfoGrid
                items={[
                  { label: "Unit", value: selectedRecord.unit || "-" },
                  {
                    label: "Low-stock Threshold",
                    value: fmtQty(
                      selectedRecord.lowStockThreshold ?? selectedRecord.minLevel,
                      selectedRecord.unit
                    ),
                  },
                  { label: "Last Used", value: formatDisplayDateTime(selectedRecord.lastUsed) },
                  { label: "Last Updated", value: formatDisplayDateTime(selectedRecord.lastUpdated || selectedRecord.updatedAt) },
                ]}
              />
            </>
          ) : (
            <>
              <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
                <StatTile label="Product" value={selectedRecord.product || "-"} />
                <StatTile
                  label="Quantity"
                  value={fmtQty(selectedRecord.quantity, selectedRecord.unit)}
                  highlight
                />
              </Box>
              <InfoGrid
                items={[
                  { label: "Type", value: selectedRecord.isByProduct ? "By-product" : "Main product" },
                  { label: "Unit", value: selectedRecord.unit || "-" },
                  { label: "Last Updated", value: formatDisplayDateTime(selectedRecord.lastUpdated) },
                ]}
                columns={3}
              />
            </>
          )}
        </DetailDialogShell>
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
