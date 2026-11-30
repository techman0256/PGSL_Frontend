import { useState, useMemo } from "react";
import { useForm, Controller, useFieldArray, useWatch } from "react-hook-form";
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
  Snackbar,
  Alert,
  MenuItem,
  Select,
  FormControl,
  FormHelperText,
  IconButton,
} from "@mui/material";

import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import LockedField from "../components/common/LockedField";
import ContractNotice from "../components/common/ContractNotice";
import DeleteConfirmDialog from "../components/common/DeleteConfirmDialog";
import FormDatePicker from "../components/common/FormDatePicker";
import FormTimePicker from "../components/common/FormTimePicker";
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
  FormFooter,
  SubmitButton,
  NoteBox,
  MilkTypeDot,
  StatTile,
  InfoGrid,
  FieldLabel,
  DetailDialogShell,
  RowActions,
  SearchBox,
  LoadMore,
} from "../components/common/DetailDialogParts";

import {
  getProcessingBatches,
  getAvailableStorageBatches,
  createProcessingBatch,
  deleteProcessingBatch,
} from "../services/processingService";
import { getRawMaterials, getFinishedProducts } from "../services/inventoryService";
import {
  getPlantDate,
  getPlantTime,
  formatDisplayDate,
  formatDisplayTime,
  matchesDateFilter,
} from "../utils/dateTime";
import { getErrorMessage } from "../utils/errorMessage";

const BY_PRODUCT_OPTIONS = ["Cream", "Whey", "Buttermilk", "Skimmed Milk"];
const PAGE_SIZE = 10;

const getRowId = (row) => row.id || row.processingId;

const fmtQty = (value, unit) => {
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString()}${unit ? ` ${unit}` : ""}` : "-";
};

// Material / by-product line items come back in a few shapes from the API.
const itemName = (item) => item?.material || item?.byProduct || item?.name || item?.product || "-";
const itemQty = (item) => fmtQty(item?.quantityUsed ?? item?.quantity, item?.unit);

function MilkTypeLabel({ type }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
      <MilkTypeDot type={type} />
      {type || "-"}
    </Box>
  );
}

/** Removable line-item chip. */
function ItemChip({ label, onRemove }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        pl: 1.25,
        pr: onRemove ? 0.25 : 1.25,
        py: 0.25,
        borderRadius: "999px",
        bgcolor: BRAND.soft,
        border: "1px solid #BFDBFE",
        color: "#1E3A8A",
        fontSize: "12px",
        fontWeight: 600,
      }}
    >
      {label}
      {onRemove && (
        <IconButton
          size="small"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          sx={{ p: 0.25, color: "#1E3A8A", "&:hover": { bgcolor: "#DBEAFE" } }}
        >
          <CloseRoundedIcon sx={{ fontSize: 14 }} />
        </IconButton>
      )}
    </Box>
  );
}

/** Bordered sub-section within the form. */
function SubPanel({ title, subtitle, children }) {
  return (
    <Box sx={{ p: 2, height: "100%", boxSizing: "border-box", bgcolor: "#F8FAFC", borderRadius: "10px", border: `1px solid ${BRAND.border}` }}>
      <Typography sx={{ fontSize: "13px", fontWeight: 700, color: BRAND.ink }}>{title}</Typography>
      {subtitle && (
        <Typography sx={{ fontSize: "12px", color: BRAND.muted, mb: 1.5 }}>{subtitle}</Typography>
      )}
      {children}
    </Box>
  );
}

const addButtonSx = {
  height: 40,
  width: "100%",
  fontSize: "13px",
  borderRadius: "8px",
  bgcolor: "#FFFFFF",
  color: BRAND.main,
  border: "1px solid #BFDBFE",
  "&:hover": { bgcolor: BRAND.soft },
};

export default function MilkProcessing() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDeleteProcessingBatches = canDeleteOperationalRecords(user?.role);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [activeTab, setActiveTab] = useState("Liquid Milk");
  const [productFilter, setProductFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const {
    data: processingQueryData,
    isLoading,
    isError: processingQueryFailed,
    error: processingQueryError,
  } = useQuery({
    queryKey: ["processing-batches"],
    queryFn: getProcessingBatches,
  });

  const { data: storageRecords = [] } = useQuery({
    queryKey: ["processing-available-batches"],
    queryFn: getAvailableStorageBatches,
  });

  const { data: rawMaterials = [] } = useQuery({
    queryKey: ["inventory-raw-materials"],
    queryFn: getRawMaterials,
  });
  const { data: finishedProducts = [] } = useQuery({
    queryKey: ["inventory-finished-products"],
    queryFn: getFinishedProducts,
  });

  const batches = useMemo(() => processingQueryData?.data || [], [processingQueryData]);
  const backendPersisted = processingQueryData?.backendPersisted ?? false;
  const contractNotice = processingQueryData?.contractNotice;

  const productNames = useMemo(
    () => [...new Set(batches.map((b) => b.product).filter(Boolean))].sort(),
    [batches]
  );

  const filteredBatches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return batches.filter(
      (b) =>
        (!productFilter || b.product === productFilter) &&
        matchesDateFilter(b.date, dateFilter) &&
        (!term ||
          String(b.processingId || "").toLowerCase().includes(term) ||
          String(b.inputBatchId || "").toLowerCase().includes(term))
    );
  }, [batches, productFilter, dateFilter, search]);
  const visibleBatches = filteredBatches.slice(0, visibleCount);
  const resetPaging = () => setVisibleCount(PAGE_SIZE);
  const activeFilterCount = [productFilter, dateFilter, search.trim()].filter(Boolean).length;
  const clearFilters = () => {
    setProductFilter("");
    setDateFilter("");
    setSearch("");
    resetPaging();
  };

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: {
      inputMilkBatch: "",
      inputQuantity: "300",
      processingDate: getPlantDate(),
      processingTime: getPlantTime(),
      outputQuantity: "294",
      unit: "L",
      remarks: "Record final output after processing.",
      materialType: "",
      materialQty: "",
      byProductType: "",
      byProductQty: "",
      byProductUnit: "L",
      addedMaterials: [],
      addedByProducts: [],
    },
  });

  const { fields: materialFields, append: appendMaterial, remove: removeMaterial } =
    useFieldArray({ control, name: "addedMaterials" });

  const { fields: byProductFields, append: appendByProduct, remove: removeByProduct } =
    useFieldArray({ control, name: "addedByProducts" });

  const watchedBatchId = useWatch({ control, name: "inputMilkBatch", defaultValue: "" });
  const watchedUnit = useWatch({ control, name: "unit", defaultValue: "L" });
  const watchedByProductUnit = useWatch({ control, name: "byProductUnit", defaultValue: "L" });
  const watchedMaterialType = useWatch({ control, name: "materialType", defaultValue: "" });
  const watchedMaterialQty = useWatch({ control, name: "materialQty", defaultValue: "" });
  const watchedByProductType = useWatch({ control, name: "byProductType", defaultValue: "" });
  const watchedByProductQty = useWatch({ control, name: "byProductQty", defaultValue: "" });
  const selectedMaterial = useMemo(
    () => rawMaterials.find((material) => material.material === watchedMaterialType),
    [rawMaterials, watchedMaterialType]
  );
  const processableProducts = useMemo(
    () => finishedProducts.filter((product) => !product.isByProduct),
    [finishedProducts]
  );
  const selectedProduct = useMemo(
    () => processableProducts.find((product) => product.product === activeTab) ||
      processableProducts[0],
    [activeTab, processableProducts]
  );
  const activeProductName = selectedProduct?.product || "";
  const outputUnit = selectedProduct?.unit || watchedUnit || "-";

  const selectedStorageBatch = useMemo(
    () => storageRecords.find((s) => s.batchId === watchedBatchId),
    [watchedBatchId, storageRecords]
  );

  // Determine milk type from selected storage batch
  const selectedMilkType = useMemo(() => {
    if (selectedStorageBatch?.milkType) {
      return selectedStorageBatch.milkType.replace(" Milk", "");
    }
    return "Cow";
  }, [selectedStorageBatch]);

  const handleProductTypeChange = (nextProduct) => {
    setActiveTab(nextProduct);
    const product = processableProducts.find((item) => item.product === nextProduct);
    setValue("unit", product?.unit || "L");
  };

  const handleAddMaterialItem = () => {
    if (!watchedMaterialType || !watchedMaterialQty) return;
    appendMaterial({
      material: watchedMaterialType,
      quantity: Number(watchedMaterialQty),
      unit: selectedMaterial?.unit || "Kg",
    });
    setValue("materialType", "");
    setValue("materialQty", "");
  };

  const handleAddByProductItem = () => {
    if (!watchedByProductType || !watchedByProductQty) return;
    appendByProduct({
      byProduct: watchedByProductType,
      quantity: Number(watchedByProductQty),
      unit: watchedByProductUnit || "L",
    });
    setValue("byProductQty", "");
  };

  const createMutation = useMutation({
    mutationFn: createProcessingBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["processing-batches"] });
      queryClient.invalidateQueries({ queryKey: ["processing-available-batches"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-raw-materials"] });
      queryClient.invalidateQueries({ queryKey: ["dispatch-available-products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      setSnackbar({
        open: true,
        message: "Processing batch recorded successfully!",
        severity: "success",
      });
      reset({
        inputMilkBatch: "",
        inputQuantity: "",
        processingDate: getPlantDate(),
        processingTime: getPlantTime(),
        outputQuantity: "",
        unit: selectedProduct?.unit || "L",
        remarks: "",
        materialType: "",
        materialQty: "",
        byProductType: "",
        byProductQty: "",
        byProductUnit: "L",
        addedMaterials: [],
        addedByProducts: [],
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to record processing batch"),
        severity: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProcessingBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["processing-batches"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setDeleteTarget(null);
      setSnackbar({
        open: true,
        message: "Processing batch deleted.",
        severity: "info",
      });
    },
    onError: (err) => {
      setSnackbar({
        open: true,
        message: getErrorMessage(err, "Failed to delete processing batch"),
        severity: "error",
      });
    },
  });

  const onSubmit = (formData) => {
    const inputQuantity = Number(formData.inputQuantity);
    const milkLeft = Number(selectedStorageBatch?.milkLeft);

    if (
      selectedStorageBatch &&
      Number.isFinite(milkLeft) &&
      inputQuantity > milkLeft
    ) {
      setError("inputQuantity", {
        type: "validate",
        message: `Cannot exceed ${milkLeft} L remaining in this batch.`,
      });
      return;
    }

    createMutation.mutate({
      ...formData,
      productType: activeProductName,
      unit: selectedProduct?.unit || formData.unit,
      milkType: selectedMilkType,
      materialsUsed: formData.addedMaterials,
      byProducts: formData.addedByProducts,
    });
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="Milk Processing"
        subtitle="Process stored milk into liquid milk and dairy products."
      />

      <ContractNotice notice={contractNotice} backendPersisted={backendPersisted} />
      {processingQueryFailed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(processingQueryError, "Could not load processing batches.")}
        </Alert>
      )}

      {/* Form Card: Create Processing Batch */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <CardHeader icon={<FactoryOutlinedIcon />} title="Create Processing Batch" />

        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2.5}>
            {/* Row 1: Input Milk Batch & Processing ID */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={labelSx}>Input Milk Batch</Typography>
              <Controller
                name="inputMilkBatch"
                control={control}
                rules={{ required: "Input Milk Batch is required" }}
                render={({ field }) => (
                  <FormControl fullWidth size="small" error={Boolean(errors.inputMilkBatch)}>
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
                            Select a stored batch...
                          </Typography>
                        )
                      }
                    >
                      {storageRecords.length === 0 && (
                        <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                          No stored batches are available for processing
                        </MenuItem>
                      )}
                      {storageRecords.map((s) => (
                        <MenuItem key={s.batchId} value={s.batchId} sx={{ fontSize: "13px" }}>
                          {s.batchId} · {s.milkType || "Milk"} · {s.milkLeft ?? 0} L left
                        </MenuItem>
                      ))}
                    </Select>
                    {errors.inputMilkBatch && (
                      <FormHelperText>{errors.inputMilkBatch.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
              {selectedStorageBatch && (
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
                  <MilkTypeDot type={selectedMilkType} />
                  <Typography sx={{ fontSize: "12px", fontWeight: 600, color: BRAND.ink }}>
                    {selectedMilkType}
                  </Typography>
                  <Typography sx={{ fontSize: "10px", fontWeight: 700, color: BRAND.muted }}>
                    AVAILABLE
                  </Typography>
                  <Typography sx={{ fontSize: "12px", fontWeight: 700, color: BRAND.main }}>
                    {fmtQty(selectedStorageBatch.milkLeft ?? 0, "L")}
                  </Typography>
                </Box>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <LockedField
                label="Processing ID"
                bottomNote="Auto-generated when the batch is saved"
              />
            </Grid>

            {/* Row 2: Input Quantity, Date, Time */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Input Quantity (Litres)</Typography>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 300"
                slotProps={{
                  htmlInput: { step: "any" },
                  input: { endAdornment: <UnitAdornment unit="L" /> },
                }}
                {...register("inputQuantity", {
                  required: "Input quantity is required",
                  min: { value: 1, message: "Must be greater than 0" },
                  validate: (value) => {
                    const quantity = Number(value);
                    const milkLeft = Number(selectedStorageBatch?.milkLeft);

                    if (
                      selectedStorageBatch &&
                      Number.isFinite(milkLeft) &&
                      quantity > milkLeft
                    ) {
                      return `Cannot exceed ${milkLeft} L remaining in this batch.`;
                    }

                    return true;
                  },
                })}
                error={Boolean(errors.inputQuantity)}
                helperText={errors.inputQuantity?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Processing Date</Typography>
              <FormDatePicker
                control={control}
                name="processingDate"
                rules={{ required: "Date is required" }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Processing Time</Typography>
              <FormTimePicker
                control={control}
                name="processingTime"
                rules={{ required: "Time is required" }}
              />
            </Grid>

            {/* Row 3: Product Type, Output & Remarks */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Product Type</Typography>
              <FormControl fullWidth size="small">
                <Select
                  value={activeProductName}
                  displayEmpty
                  onChange={(e) => handleProductTypeChange(e.target.value)}
                  sx={{ fontSize: "13px" }}
                  renderValue={(value) =>
                    value ? (
                      <Typography component="span" sx={{ fontSize: "13px", fontWeight: 500 }}>
                        {value}
                      </Typography>
                    ) : (
                      <Typography component="span" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                        Select a product...
                      </Typography>
                    )
                  }
                >
                  {processableProducts.length === 0 && (
                    <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                      No processable products are configured in Inventory
                    </MenuItem>
                  )}
                  {processableProducts.map((product) => (
                    <MenuItem
                      key={`${product.product}-${product.unit}`}
                      value={product.product}
                      sx={{ fontSize: "13px" }}
                    >
                      {product.product} ({product.unit})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Output Quantity</Typography>
              <input type="hidden" {...register("unit")} />
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="e.g. 294"
                slotProps={{
                  htmlInput: { step: "any" },
                  input: { endAdornment: <UnitAdornment unit={outputUnit} /> },
                }}
                {...register("outputQuantity", {
                  required: "Output quantity is required",
                  min: { value: 1, message: "Must be greater than 0" },
                })}
                error={Boolean(errors.outputQuantity)}
                helperText={errors.outputQuantity?.message}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Typography sx={labelSx}>Remarks</Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Record final output after processing."
                {...register("remarks")}
                sx={{ "& input": { fontSize: "13px" } }}
              />
            </Grid>

            {/* Row 5: Raw Materials & By-products */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SubPanel
                title="Raw Materials Used"
                subtitle="Optional · e.g. Citric Acid, Starter Culture, Salt. Deducted from Inventory."
              >
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography sx={labelSx}>Material</Typography>
                    <FormControl fullWidth size="small">
                      <Select
                        value={watchedMaterialType || ""}
                        onChange={(e) => setValue("materialType", e.target.value)}
                        displayEmpty
                        sx={{ fontSize: "13px" }}
                      >
                        <MenuItem value="" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                          Select material
                        </MenuItem>
                        {rawMaterials.map((m) => (
                          <MenuItem key={m._id || m.material} value={m.material} sx={{ fontSize: "13px" }}>
                            {m.material} · {m.availableQuantity} {m.unit} available
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 7, sm: 3.5 }}>
                    <Typography sx={labelSx}>Quantity</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      placeholder="0"
                      slotProps={{
                        htmlInput: { step: "any" },
                        input: { endAdornment: <UnitAdornment unit={selectedMaterial?.unit || "-"} /> },
                      }}
                      value={watchedMaterialQty || ""}
                      onChange={(e) => setValue("materialQty", e.target.value)}
                      sx={{ "& input": { fontSize: "13px" } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 5, sm: 2.5 }} sx={{ display: "flex", alignItems: "flex-end" }}>
                    <Button
                      startIcon={<AddRoundedIcon />}
                      onClick={handleAddMaterialItem}
                      disabled={!watchedMaterialType || !watchedMaterialQty}
                      sx={addButtonSx}
                    >
                      Add
                    </Button>
                  </Grid>
                </Grid>
                {materialFields.length > 0 && (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1.5 }}>
                    {materialFields.map((f, idx) => (
                      <ItemChip
                        key={f.id}
                        label={`${f.material}: ${f.quantity} ${f.unit}`}
                        onRemove={() => removeMaterial(idx)}
                      />
                    ))}
                  </Box>
                )}
              </SubPanel>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <SubPanel
                title="By-product Outputs"
                subtitle="Optional · record additional outputs, such as separated cream."
              >
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <Typography sx={labelSx}>By-product</Typography>
                    <FormControl fullWidth size="small">
                      <Select
                        value={watchedByProductType || ""}
                        displayEmpty
                        onChange={(e) => setValue("byProductType", e.target.value)}
                        sx={{ fontSize: "13px" }}
                      >
                        <MenuItem value="" sx={{ fontSize: "13px", color: "#9CA3AF" }}>
                          Select by-product
                        </MenuItem>
                        {BY_PRODUCT_OPTIONS.map((bp) => (
                          <MenuItem key={bp} value={bp} sx={{ fontSize: "13px" }}>
                            {bp}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Typography sx={labelSx}>Quantity</Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      placeholder="e.g. 6"
                      slotProps={{ htmlInput: { step: "any" } }}
                      value={watchedByProductQty || ""}
                      onChange={(e) => setValue("byProductQty", e.target.value)}
                      sx={{ "& input": { fontSize: "13px" } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 4 }}>
                    <Typography sx={labelSx}>Unit</Typography>
                    <OptionTiles
                      options={["L", "Kg"]}
                      value={watchedByProductUnit || "L"}
                      onChange={(val) => setValue("byProductUnit", val)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Button
                      startIcon={<AddRoundedIcon />}
                      onClick={handleAddByProductItem}
                      disabled={!watchedByProductType || !watchedByProductQty}
                      sx={addButtonSx}
                    >
                      Add by-product
                    </Button>
                  </Grid>
                </Grid>
                {byProductFields.length > 0 && (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1.5 }}>
                    {byProductFields.map((f, idx) => (
                      <ItemChip
                        key={f.id}
                        label={`${f.byProduct}: ${f.quantity} ${f.unit}`}
                        onRemove={() => removeByProduct(idx)}
                      />
                    ))}
                  </Box>
                )}
              </SubPanel>
            </Grid>
          </Grid>

          <FormFooter note="Only quality-tested batches in Raw Milk Storage are listed. Processing ID is assigned when saved.">
            <SubmitButton pending={createMutation.isPending}>Save Processing Batch</SubmitButton>
          </FormFooter>
        </form>
      </Paper>

      {/* Table Card: Recent Processing Batches */}
      <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
        <TableHeader
          title="Recent Processing Batches"
          subtitle={`Latest batches · showing ${visibleBatches.length} of ${filteredBatches.length}`}
        />
        <FilterToolbar activeCount={activeFilterCount} onClear={clearFilters}>
          <SearchBox
            value={search}
            placeholder="Search batch / processing ID"
            onChange={(value) => {
              setSearch(value);
              resetPaging();
            }}
          />
          <FilterSelect
            label="Product"
            allLabel="All products"
            options={productNames}
            value={productFilter}
            onChange={(value) => {
              setProductFilter(value);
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
                <TableCell sx={headCellSx}>Processing ID</TableCell>
                <TableCell sx={headCellSx}>Input Batch</TableCell>
                <TableCell sx={headCellSx}>Milk Type</TableCell>
                <TableCell align="right" sx={headCellSx}>Input</TableCell>
                <TableCell sx={headCellSx}>Product</TableCell>
                <TableCell align="right" sx={headCellSx}>Output</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableStateRow
                colSpan={8}
                loading={isLoading}
                empty={visibleBatches.length === 0}
                message={
                  batches.length === 0
                    ? "No processing batches recorded yet."
                    : "No processing batches match your filters."
                }
              />
              {!isLoading &&
                visibleBatches.map((row) => (
                  <TableRow key={getRowId(row)} hover>
                    <TableCell sx={{ ...bodyCellSx, pl: 3 }}>{formatDisplayDate(row.date)}</TableCell>
                    <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.03em" }}>
                      {row.processingId}
                    </TableCell>
                    <TableCell sx={{ ...bodyCellSx, color: "#475569" }}>{row.inputBatchId || "-"}</TableCell>
                    <TableCell sx={bodyCellSx}>
                      <MilkTypeLabel type={row.milkType} />
                    </TableCell>
                    <TableCell align="right" sx={bodyCellSx}>
                      {fmtQty(row.inputQuantity, "L")}
                    </TableCell>
                    <TableCell sx={bodyCellSx}>
                      <StatusPill label={row.product || "-"} tone="blue" />
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {fmtQty(row.outputQuantity, row.unit)}
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                      <RowActions
                        onView={() => setSelectedRecord(row)}
                        onDelete={canDeleteProcessingBatches ? () => setDeleteTarget(row) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        <LoadMore
          remaining={filteredBatches.length - visibleBatches.length}
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          label="Load more batches"
        />

        <Box sx={{ px: 3, pb: 1.5, pt: filteredBatches.length > visibleBatches.length ? 0 : 2 }}>
          <Typography sx={{ fontSize: "12px", color: BRAND.muted }}>
            Input milk in litres · Liquid Milk output in L · Dairy product output in Kg.
          </Typography>
        </Box>
      </Paper>

      {/* Details Modal */}
      {selectedRecord && (
        <DetailDialogShell
          open
          onClose={() => setSelectedRecord(null)}
          title="Processing Batch Details"
          icon={<FactoryOutlinedIcon />}
        >
          <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
            <StatTile label="Product" value={selectedRecord.product || "-"} />
            <StatTile label="Input" value={fmtQty(selectedRecord.inputQuantity, "L")} />
            <StatTile
              label="Output"
              value={fmtQty(selectedRecord.outputQuantity, selectedRecord.unit)}
              highlight
            />
          </Box>
          <InfoGrid
            items={[
              { label: "Processing ID", value: selectedRecord.processingId || "-" },
              { label: "Input Batch ID", value: selectedRecord.inputBatchId || "-" },
              { label: "Milk Type", value: <MilkTypeLabel type={selectedRecord.milkType} /> },
              { label: "Processing Date", value: formatDisplayDate(selectedRecord.date) },
              { label: "Processing Time", value: formatDisplayTime(selectedRecord.time) },
            ]}
          />
          {[
            { label: "Materials Used", items: selectedRecord.materialsUsed },
            { label: "By-products", items: selectedRecord.byProducts },
          ].map(({ label, items }) => (
            <Box key={label} sx={{ p: 1.75, border: `1px solid ${BRAND.border}`, borderRadius: "10px" }}>
              <FieldLabel>{label}</FieldLabel>
              {Array.isArray(items) && items.length > 0 ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                  {items.map((item, i) => (
                    <ItemChip key={i} label={`${itemName(item)}: ${itemQty(item)}`} />
                  ))}
                </Box>
              ) : (
                <Typography sx={{ fontSize: "13px", color: BRAND.muted }}>None</Typography>
              )}
            </Box>
          ))}
          {selectedRecord.remarks && <NoteBox>{selectedRecord.remarks}</NoteBox>}
        </DetailDialogShell>
      )}

      {/* Delete Confirmation */}
      {canDeleteProcessingBatches && (
        <DeleteConfirmDialog
          open={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(getRowId(deleteTarget))}
          loading={deleteMutation.isPending}
          details={
            deleteTarget && [
              { label: "Processing ID", value: deleteTarget.processingId },
              { label: "Date", value: formatDisplayDate(deleteTarget.date) },
              { label: "Input batch", value: deleteTarget.inputBatchId || "-" },
              {
                label: "Product · Output",
                value: `${deleteTarget.product || "-"} · ${fmtQty(deleteTarget.outputQuantity, deleteTarget.unit)}`,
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
