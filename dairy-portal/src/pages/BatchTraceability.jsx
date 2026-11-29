import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Dialog,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import LocalDrinkOutlinedIcon from "@mui/icons-material/LocalDrinkOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";
import FactoryOutlinedIcon from "@mui/icons-material/FactoryOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";

import { BRAND, headCellSx, bodyCellSx } from "../components/common/uiTokens";
import {
  PageHeader,
  CardHeader,
  TableHeader,
  FilterToolbar,
  FilterSelect,
  StatusPill,
  MilkTypeDot,
  StatTile,
  InfoGrid,
  DetailDialogShell,
  RowActions,
} from "../components/common/DetailDialogParts";
import { getBatchTraceability } from "../services/traceabilityService";
import { getReceptions } from "../services/receptionService";
import { getErrorMessage } from "../utils/errorMessage";
import { formatDisplayDate, formatDisplayDateTime } from "../utils/dateTime";
import { normalizeMilkType } from "../utils/milkType";

/* ---------- Stage metadata ---------- */

const TYPE_META = {
  milkReception: { label: "Reception", Icon: LocalDrinkOutlinedIcon, color: "#2563EB", bg: "#DBEAFE", column: 0 },
  qualityTest: { label: "Quality test", Icon: ScienceOutlinedIcon, color: "#0D9488", bg: "#CCFBF1", column: 1 },
  storage: { label: "Storage", Icon: WarehouseOutlinedIcon, color: "#7C3AED", bg: "#EDE9FE", column: 2 },
  processing: { label: "Processing", Icon: FactoryOutlinedIcon, color: "#B45309", bg: "#FEF3C7", column: 3 },
  finishedProduct: { label: "Finished product", Icon: Inventory2OutlinedIcon, color: "#15803D", bg: "#DCFCE7", column: 4 },
  byProduct: { label: "By-product", Icon: LayersOutlinedIcon, color: "#9333EA", bg: "#F3E8FF", column: 4 },
  dispatch: { label: "Dispatch", Icon: LocalShippingOutlinedIcon, color: "#C2410C", bg: "#FFEDD5", column: 5 },
};
const FALLBACK_META = { label: "Stage", Icon: AccountTreeOutlinedIcon, color: "#64748B", bg: "#F1F5F9", column: 6 };
const metaFor = (type) => TYPE_META[type] || FALLBACK_META;

// The journey strip covers the plant stages up to processing.
const JOURNEY = [
  { key: "reception", label: "Reception", types: ["milkReception"], meta: TYPE_META.milkReception },
  { key: "quality", label: "Quality test", types: ["qualityTest"], meta: TYPE_META.qualityTest },
  { key: "storage", label: "Storage", types: ["storage"], meta: TYPE_META.storage },
  { key: "processing", label: "Processing", types: ["processing"], meta: TYPE_META.processing },
];

const COL_WIDTH = 300;
const ROW_HEIGHT = 128;
const NODE_WIDTH = 240;

/* ---------- Formatting helpers ---------- */

const fmtNum = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString() : "-";
};
const fmtQty = (value, unit = "L") => (value == null ? "-" : `${fmtNum(value)} ${unit || ""}`.trim());

const statusTone = (status) => {
  const s = String(status || "").toLowerCase();
  if (["completed", "complete", "done", "passed", "dispatched"].includes(s)) return "green";
  if (["available", "in stock", "active", "stored"].includes(s)) return "blue";
  if (["partial", "partially processed", "pending", "in progress", "low stock"].includes(s)) return "amber";
  if (["failed", "rejected"].includes(s)) return "red";
  return "slate";
};
const statusLabel = (node) => {
  if (node.type === "byProduct" && !node.status) return "By-product";
  const s = String(node.status || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "-";
};

/** Title + supporting lines shown on a graph node and in the stage table. */
function nodeText(node) {
  switch (node.type) {
    case "milkReception":
      return {
        title: node.batchId,
        lines: [`${normalizeMilkType(node.milkType) || "Milk"} · ${fmtQty(node.quantity, node.unit)}`],
      };
    case "qualityTest":
      return { title: `Fat ${node.fat}% · SNF ${node.snf}%`, lines: [`Temperature ${node.temperature} °C`] };
    case "storage":
      return { title: node.siloNumber || "Silo", lines: [`${fmtQty(node.quantity, "L")} stored`] };
    case "processing":
      return {
        title: node.product || "Processed product",
        lines: [
          node.batchId,
          `${fmtQty(node.inputQuantity, "L")} → ${fmtQty(node.outputQuantity, node.unit)}`,
        ].filter(Boolean),
      };
    case "dispatch":
      return {
        title: node.dispatchId,
        lines: [node.customer, `${fmtQty(node.quantity, node.unit)} · ${node.channel || "-"}`].filter(Boolean),
      };
    default:
      return {
        title: node.product || node.label,
        lines: [
          fmtQty(node.quantity, node.unit),
          node.status === "depleted" ? "No inventory remaining" : node.isByProduct ? "Child output" : "In inventory",
        ],
      };
  }
}

const nodeQuantity = (node) =>
  node.quantity != null
    ? fmtQty(node.quantity, node.unit || "L")
    : node.inputQuantity != null
      ? `${fmtQty(node.inputQuantity, "L")} in`
      : "-";

/** Label / value rows for the node details dialog. Missing fields are skipped. */
function nodeDetails(node) {
  const rows = [
    ["Batch ID", node.batchId],
    ["Dispatch ID", node.dispatchId],
    ["Product", node.product],
    ["Milk Type", node.milkType && normalizeMilkType(node.milkType)],
    ["Silo", node.siloNumber],
    ["Fat", node.fat != null && `${node.fat}%`],
    ["SNF", node.snf != null && `${node.snf}%`],
    ["Temperature", node.temperature != null && `${node.temperature} °C`],
    ["Input Quantity", node.inputQuantity != null && fmtQty(node.inputQuantity, "L")],
    ["Output Quantity", node.outputQuantity != null && fmtQty(node.outputQuantity, node.unit)],
    ["Quantity", node.quantity != null && fmtQty(node.quantity, node.unit || "L")],
    ["Customer", node.customer],
    ["Channel", node.channel],
    ["Received", node.receivedAt && formatDisplayDateTime(node.receivedAt)],
    ["Date", (node.date || node.testDate || node.processingDate || node.storageDate) &&
      formatDisplayDate(node.date || node.testDate || node.processingDate || node.storageDate)],
    ["Dispatch Date", node.dispatchDate && formatDisplayDate(node.dispatchDate)],
  ];
  return rows.filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}

/* ---------- Graph layout ---------- */

function buildFlow(trace) {
  const { nodes, edges } = trace;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const root = nodes.find((node) => node.type === "milkReception");
  const quality = nodes.find((node) => node.type === "qualityTest");
  const storage = nodes.find((node) => node.type === "storage");

  // Edges: the reception → quality → storage chain is drawn explicitly; the API's own
  // edges cover everything after it. Duplicates and the reception → storage shortcut are dropped.
  const graphEdges = [];
  const seen = new Set();
  const addEdge = (from, to, relationship, quantity) => {
    const key = `${from}->${to}`;
    if (!byId.has(from) || !byId.has(to) || seen.has(key)) return;
    seen.add(key);
    graphEdges.push({
      id: `trace-${key}`,
      source: from,
      target: to,
      type: "smoothstep",
      pathOptions: { borderRadius: 14 },
      animated: relationship === "processed",
      label: quantity ? `${fmtNum(quantity)} L` : undefined,
      markerEnd: { type: MarkerType.ArrowClosed, color: "#94A3B8", width: 16, height: 16 },
      style: { stroke: "#94A3B8", strokeWidth: 1.5 },
      labelStyle: { fontSize: 11, fontWeight: 600, fill: "#334155" },
      labelBgStyle: { fill: "#FFFFFF", stroke: "#E2E8F0" },
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 999,
    });
  };

  const chain = [root, quality, storage].filter(Boolean);
  chain.forEach((stage, i) => i > 0 && addEdge(chain[i - 1].id, stage.id, "stage-transition"));
  edges
    .filter((edge) => !(root && storage && edge.from === root.id && edge.to === storage.id))
    .forEach((edge) => addEdge(edge.from, edge.to, edge.relationship, edge.quantity));

  // Tidy-tree layout: columns by stage, rows by leaf order so sibling branches never overlap.
  const children = new Map();
  const hasParent = new Set();
  graphEdges.forEach(({ source, target }) => {
    if (!children.has(source)) children.set(source, []);
    children.get(source).push(target);
    hasParent.add(target);
  });

  const positions = new Map();
  const visiting = new Set();
  let nextRow = 0;
  const place = (id, depth) => {
    visiting.add(id);
    const kids = (children.get(id) || []).filter((kid) => !positions.has(kid) && !visiting.has(kid));
    let y;
    if (kids.length === 0) {
      y = nextRow * ROW_HEIGHT;
      nextRow += 1;
    } else {
      // A sibling's subtree may already have placed a shared child; reuse that position.
      const ys = kids.map((kid) => (positions.has(kid) ? positions.get(kid).y : place(kid, depth + 1)));
      y = (Math.min(...ys) + Math.max(...ys)) / 2;
    }
    const column = TYPE_META[byId.get(id)?.type]?.column ?? depth;
    positions.set(id, { x: column * COL_WIDTH, y });
    visiting.delete(id);
    return y;
  };

  const starts = [
    ...(root ? [root] : []),
    ...nodes.filter((node) => node !== root && !hasParent.has(node.id)),
  ];
  starts.forEach((node) => !positions.has(node.id) && place(node.id, 0));
  nodes.forEach((node) => !positions.has(node.id) && place(node.id, metaFor(node.type).column));

  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      type: "traceNode",
      position: positions.get(node.id),
      data: { node },
    })),
    edges: graphEdges,
  };
}

/* ---------- Graph pieces ---------- */

const hiddenHandle = { opacity: 0, width: 6, height: 6, border: "none" };

function TraceFlowNode({ data, selected }) {
  const { node } = data;
  const meta = metaFor(node.type);
  const { title, lines } = nodeText(node);
  const Icon = meta.Icon;

  return (
    <Box
      sx={{
        width: NODE_WIDTH,
        bgcolor: "#FFFFFF",
        borderRadius: "12px",
        border: `1px solid ${selected ? meta.color : BRAND.border}`,
        boxShadow: selected
          ? `0 0 0 3px ${meta.bg}, 0 8px 20px rgba(15, 23, 42, 0.10)`
          : "0 1px 3px rgba(15, 23, 42, 0.08)",
        p: 1.5,
        cursor: "pointer",
        transition: "box-shadow .15s ease, border-color .15s ease",
        "&:hover": { borderColor: meta.color },
      }}
    >
      <Handle type="target" position={Position.Left} style={hiddenHandle} />
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
        <Box
          sx={{
            width: 26,
            height: 26,
            borderRadius: "8px",
            bgcolor: meta.bg,
            color: meta.color,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          <Icon sx={{ fontSize: 15 }} />
        </Box>
        <Typography sx={{ flex: 1, fontSize: "11.5px", fontWeight: 700, color: meta.color }} noWrap>
          {meta.label}
        </Typography>
        <StatusPill label={statusLabel(node)} tone={statusTone(node.status)} />
      </Box>
      <Typography sx={{ fontSize: "13px", fontWeight: 700, color: BRAND.ink, lineHeight: 1.35 }} noWrap title={title}>
        {title || "-"}
      </Typography>
      {lines.map((line) => (
        <Typography key={line} sx={{ fontSize: "12px", color: BRAND.muted, lineHeight: 1.45 }} noWrap title={line}>
          {line}
        </Typography>
      ))}
      <Handle type="source" position={Position.Right} style={hiddenHandle} />
    </Box>
  );
}

const nodeTypes = { traceNode: TraceFlowNode };

function LineageCanvas({ flow, onNodeClick, showMiniMap = false }) {
  return (
    <ReactFlow
      nodes={flow.nodes}
      edges={flow.edges}
      nodeTypes={nodeTypes}
      onNodeClick={(_, node) => onNodeClick(node.data.node)}
      fitView
      fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
      minZoom={0.25}
      maxZoom={1.5}
      nodesDraggable
      nodesConnectable={false}
      elementsSelectable
    >
      {showMiniMap && (
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => metaFor(n.data?.node?.type).color}
          nodeBorderRadius={6}
          style={{ borderRadius: 10, border: `1px solid ${BRAND.border}` }}
        />
      )}
      <Controls position="top-left" showInteractive={false} />
      <Background gap={20} size={1} color="#E2E8F0" />
    </ReactFlow>
  );
}

function Legend({ types }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
      {types.map((type) => {
        const meta = metaFor(type);
        return (
          <Box key={type} sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: meta.color }} />
            <Typography sx={{ fontSize: "12px", color: "#475569" }}>{meta.label}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}

/* ---------- Page sections ---------- */

function JourneyStrip({ counts }) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", overflowX: "auto", pb: 0.5 }}>
      {JOURNEY.map((step, index) => {
        const count = counts[step.key] || 0;
        const done = count > 0;
        const Icon = step.meta.Icon;
        const nextDone = index < JOURNEY.length - 1 && (counts[JOURNEY[index + 1].key] || 0) > 0;
        return (
          <Box key={step.key} sx={{ display: "flex", alignItems: "flex-start", flex: index < JOURNEY.length - 1 ? 1 : "0 0 auto", minWidth: index < JOURNEY.length - 1 ? 112 : 96 }}>
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", width: 96, flexShrink: 0 }}>
              <Box
                sx={{
                  position: "relative",
                  width: 40,
                  height: 40,
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                  bgcolor: done ? step.meta.bg : "#F1F5F9",
                  color: done ? step.meta.color : "#94A3B8",
                  border: done ? "none" : "1px dashed #CBD5E1",
                }}
              >
                <Icon sx={{ fontSize: 20 }} />
                {done && (
                  <Box
                    sx={{
                      position: "absolute",
                      right: -5,
                      bottom: -5,
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      bgcolor: "#16A34A",
                      color: "#FFFFFF",
                      border: "2px solid #FFFFFF",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <CheckRoundedIcon sx={{ fontSize: 11 }} />
                  </Box>
                )}
              </Box>
              <Typography sx={{ mt: 1, fontSize: "12.5px", fontWeight: 700, color: done ? BRAND.ink : "#94A3B8" }}>
                {step.label}
              </Typography>
              <Typography sx={{ fontSize: "11.5px", color: BRAND.muted }}>
                {done ? (count > 1 ? `${count} records` : "Completed") : "Not yet"}
              </Typography>
            </Box>
            {index < JOURNEY.length - 1 && (
              <Box
                sx={{
                  flex: 1,
                  mt: "20px",
                  mx: 0.5,
                  minWidth: 16,
                  borderTop: `2px ${done && nextDone ? "solid" : "dashed"} ${done && nextDone ? "#86EFAC" : "#CBD5E1"}`,
                }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}

function SummaryTile({ label, value, note, children }) {
  return (
    <Box sx={{ flex: "1 1 160px", p: 1.75, borderRadius: "10px", bgcolor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}>
      <Typography sx={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#BFDBFE" }}>
        {label}
      </Typography>
      <Typography sx={{ mt: 0.5, fontSize: "22px", fontWeight: 700, color: "#FFFFFF", lineHeight: 1.2 }}>{value}</Typography>
      {note && <Typography sx={{ fontSize: "12px", color: "#CBD5E1", mt: 0.25 }}>{note}</Typography>}
      {children}
    </Box>
  );
}

function EmptyState() {
  return (
    <Paper elevation={0} sx={{ borderRadius: "12px", p: { xs: 3, md: 5 }, textAlign: "center" }}>
      <Box sx={{ display: "inline-grid", placeItems: "center", width: 56, height: 56, borderRadius: "16px", bgcolor: BRAND.soft, color: BRAND.main, mb: 2 }}>
        <AccountTreeOutlinedIcon sx={{ fontSize: 28 }} />
      </Box>
      <Typography sx={{ fontSize: "17px", fontWeight: 700, color: BRAND.ink }}>Trace a milk batch end to end</Typography>
      <Typography sx={{ fontSize: "13px", color: BRAND.muted, maxWidth: 520, mx: "auto", mt: 0.5, mb: 3 }}>
        Enter a Milk Reception Batch ID to see its quality test, storage silo, every processing branch,
        the products it became, and where they were dispatched.
      </Typography>
      <Box sx={{ maxWidth: 760, mx: "auto", opacity: 0.85 }}>
        <JourneyStrip counts={{}} />
      </Box>
    </Paper>
  );
}

/* ---------- Page ---------- */

export default function BatchTraceability() {
  const topRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const batchId = (searchParams.get("batch") || "").trim().toUpperCase();
  const [input, setInput] = useState(batchId);
  const [graphDialogOpen, setGraphDialogOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [stageFilter, setStageFilter] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    topRef.current?.scrollIntoView({ block: "start" });
  }, []);

  const traceQuery = useQuery({
    queryKey: ["batch-traceability", batchId],
    queryFn: () => getBatchTraceability(batchId),
    enabled: Boolean(batchId),
    retry: false,
  });
  const receptionsQuery = useQuery({ queryKey: ["receptions"], queryFn: getReceptions });

  const recentBatchIds = useMemo(
    () => (receptionsQuery.data?.data || []).map((r) => r.batchId).filter(Boolean),
    [receptionsQuery.data]
  );

  const trace = traceQuery.data;
  const flow = useMemo(() => (trace ? buildFlow(trace) : null), [trace]);

  const rootNode = trace?.nodes.find((node) => node.type === "milkReception");
  const counts = useMemo(() => {
    const result = {};
    JOURNEY.forEach((step) => {
      result[step.key] = (trace?.nodes || []).filter((node) => step.types.includes(node.type)).length;
    });
    return result;
  }, [trace]);
  const presentTypes = useMemo(
    () => Object.keys(TYPE_META).filter((type) => trace?.nodes.some((node) => node.type === type)),
    [trace]
  );

  const received = Number(trace?.rootBatch?.quantity) || 0;
  const processed = Number(trace?.summary?.inputQuantity) || 0;
  const processedPct = received > 0 ? Math.min(100, Math.round((processed / received) * 100)) : 0;

  const stageRows = useMemo(
    () =>
      [...(trace?.nodes || [])]
        .sort((a, b) => metaFor(a.type).column - metaFor(b.type).column)
        .filter((node) => !stageFilter || node.type === stageFilter),
    [trace, stageFilter]
  );

  // Previous / next stages of the selected node, for the details dialog.
  const neighbours = useMemo(() => {
    if (!selectedNode || !flow) return { from: [], to: [] };
    const byId = new Map(trace.nodes.map((node) => [node.id, node]));
    const titleOf = (id) => {
      const node = byId.get(id);
      return node ? `${metaFor(node.type).label}: ${nodeText(node).title}` : id;
    };
    return {
      from: flow.edges.filter((e) => e.target === selectedNode.id).map((e) => titleOf(e.source)),
      to: flow.edges.filter((e) => e.source === selectedNode.id).map((e) => titleOf(e.target)),
    };
  }, [selectedNode, flow, trace]);

  const runTrace = (value) => {
    const normalized = String(value || "").trim().toUpperCase();
    if (!normalized) return;
    setInput(normalized);
    setStageFilter("");
    setSearchParams({ batch: normalized });
  };

  const selectedMeta = selectedNode && metaFor(selectedNode.type);
  const SelectedIcon = selectedMeta?.Icon;

  return (
    <Box ref={topRef} sx={{ width: "100%", maxWidth: 1160, mx: "auto", p: { xs: 1, md: 2 } }}>
      <PageHeader
        title="Batch Traceability"
        subtitle="Follow a reception batch across every stage, processing branch and dispatch."
      />

      {/* Search */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: "12px" }}>
        <CardHeader icon={<SearchRoundedIcon />} title="Find a batch" />
        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            runTrace(input);
          }}
          sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}
        >
          <Autocomplete
            freeSolo
            fullWidth
            options={recentBatchIds}
            inputValue={input}
            onInputChange={(_, value) => setInput(value)}
            onChange={(_, value) => value && runTrace(value)}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                placeholder="Enter or pick a Milk Reception Batch ID, e.g. MR-20261007-004"
                slotProps={{
                  ...params.slotProps,
                  input: {
                    ...params.slotProps.input,
                    startAdornment: (
                      <InputAdornment position="start">
                        <LocalDrinkOutlinedIcon sx={{ fontSize: 18, color: BRAND.muted }} />
                      </InputAdornment>
                    ),
                  },
                  htmlInput: {
                    ...params.slotProps.htmlInput,
                    style: { fontSize: "14px", fontWeight: 600, letterSpacing: "0.03em" },
                  },
                }}
              />
            )}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={!input.trim() || traceQuery.isFetching}
            startIcon={
              traceQuery.isFetching ? <CircularProgress size={16} color="inherit" /> : <AccountTreeOutlinedIcon />
            }
            sx={{ minWidth: 150, fontSize: "13px", borderRadius: "8px" }}
          >
            Trace batch
          </Button>
        </Box>
        {recentBatchIds.length > 0 && (
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75, mt: 1.5 }}>
            <Typography sx={{ fontSize: "12px", color: BRAND.muted, mr: 0.5 }}>Recent:</Typography>
            {recentBatchIds.slice(0, 5).map((id) => (
              <ButtonBase
                key={id}
                onClick={() => runTrace(id)}
                sx={{
                  px: 1.25,
                  height: 26,
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: 600,
                  letterSpacing: "0.02em",
                  border: `1px solid ${id === batchId ? BRAND.main : "#D7DCE0"}`,
                  bgcolor: id === batchId ? BRAND.soft : "#FFFFFF",
                  color: id === batchId ? BRAND.dark : "#334155",
                  "&:hover": { borderColor: BRAND.main },
                }}
              >
                {id}
              </ButtonBase>
            ))}
          </Box>
        )}
      </Paper>

      {!batchId && <EmptyState />}

      {traceQuery.isLoading && (
        <Paper elevation={0} sx={{ borderRadius: "12px", display: "grid", placeItems: "center", py: 8 }}>
          <CircularProgress size={28} />
          <Typography sx={{ mt: 1.5, fontSize: "13px", color: BRAND.muted }}>Tracing {batchId}…</Typography>
        </Paper>
      )}
      {traceQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(traceQuery.error, `Unable to load traceability for ${batchId}.`)}
        </Alert>
      )}

      {trace && flow && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {trace.warnings?.map((warning) => (
            <Alert key={warning.code || warning.message} severity="warning">
              {warning.message}
            </Alert>
          ))}

          {/* Summary */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: "12px",
              background: "linear-gradient(135deg, #0F1E3D 0%, #1E3A8A 100%)",
              color: "#FFFFFF",
            }}
          >
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, alignItems: "center", justifyContent: "space-between" }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: "12px", color: "#BFDBFE", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  Tracing reception batch
                </Typography>
                <Typography sx={{ fontSize: { xs: "26px", md: "32px" }, fontWeight: 800, letterSpacing: "0.02em", lineHeight: 1.2 }}>
                  {trace.rootBatch.id}
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
                  {rootNode?.milkType && (
                    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, px: 1.25, py: 0.25, borderRadius: "999px", bgcolor: "rgba(255,255,255,0.12)", fontSize: "12px", fontWeight: 600 }}>
                      <MilkTypeDot type={rootNode.milkType} />
                      {normalizeMilkType(rootNode.milkType)}
                    </Box>
                  )}
                  {(rootNode?.receivedAt || rootNode?.date) && (
                    <Box sx={{ px: 1.25, py: 0.25, borderRadius: "999px", bgcolor: "rgba(255,255,255,0.12)", fontSize: "12px", fontWeight: 600 }}>
                      Received {formatDisplayDateTime(rootNode.receivedAt || rootNode.date)}
                    </Box>
                  )}
                </Box>
              </Box>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, flex: "1 1 520px", maxWidth: 640 }}>
                <SummaryTile label="Received" value={fmtQty(received, trace.rootBatch.unit)} />
                <SummaryTile label="Processed" value={fmtQty(processed, "L")} note={`${processedPct}% of batch`}>
                  <LinearProgress
                    variant="determinate"
                    value={processedPct}
                    sx={{ mt: 1, height: 5, bgcolor: "rgba(255,255,255,0.15)", "& .MuiLinearProgress-bar": { bgcolor: "#60A5FA" } }}
                  />
                </SummaryTile>
                <SummaryTile label="Remaining" value={fmtQty(Math.max(0, received - processed), "L")} note="Not yet processed" />
              </Box>
            </Box>
          </Paper>

          {/* Journey */}
          <Paper elevation={0} sx={{ p: 3, borderRadius: "12px" }}>
            <Typography sx={{ fontSize: "16px", fontWeight: 700, color: BRAND.ink, mb: 2 }}>Batch journey</Typography>
            <JourneyStrip counts={counts} />
          </Paper>

          {/* Lineage graph */}
          <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
            <TableHeader
              title="Lineage graph"
              subtitle={`${flow.nodes.length} stages · ${flow.edges.length} connections · click a card for details, drag to pan, scroll to zoom`}
            >
              <Button
                variant="outlined"
                startIcon={<OpenInFullRoundedIcon sx={{ fontSize: 16 }} />}
                onClick={() => setGraphDialogOpen(true)}
                sx={{ fontSize: "13px", borderRadius: "8px", height: 36, color: BRAND.main, borderColor: "#BFDBFE", bgcolor: BRAND.soft }}
              >
                Full screen
              </Button>
            </TableHeader>
            <Box sx={{ px: 3, pb: 1.5 }}>
              <Legend types={presentTypes} />
            </Box>
            <Box sx={{ height: { xs: 480, md: 540 }, mx: 3, mb: 3, borderRadius: "10px", border: `1px solid ${BRAND.border}`, overflow: "hidden", bgcolor: "#F8FAFC" }}>
              <LineageCanvas flow={flow} onNodeClick={setSelectedNode} />
            </Box>
          </Paper>

          {/* Stage records */}
          <Paper elevation={0} sx={{ borderRadius: "12px", overflow: "hidden" }}>
            <TableHeader title="Stage records" subtitle={`${stageRows.length} of ${trace.nodes.length} records`} />
            <FilterToolbar activeCount={stageFilter ? 1 : 0} onClear={() => setStageFilter("")}>
              <FilterSelect
                label="Stage"
                allLabel="All stages"
                options={presentTypes.map((type) => ({ value: type, label: metaFor(type).label }))}
                value={stageFilter}
                onChange={setStageFilter}
              />
            </FilterToolbar>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...headCellSx, pl: 3 }}>Stage</TableCell>
                    <TableCell sx={headCellSx}>Record</TableCell>
                    <TableCell sx={headCellSx}>Details</TableCell>
                    <TableCell align="right" sx={headCellSx}>Quantity</TableCell>
                    <TableCell sx={headCellSx}>Status</TableCell>
                    <TableCell align="right" sx={{ ...headCellSx, pr: 3 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stageRows.map((node) => {
                    const meta = metaFor(node.type);
                    const { title, lines } = nodeText(node);
                    const Icon = meta.Icon;
                    return (
                      <TableRow key={node.id} hover>
                        <TableCell sx={{ ...bodyCellSx, pl: 3 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: "7px", bgcolor: meta.bg, color: meta.color, display: "grid", placeItems: "center" }}>
                              <Icon sx={{ fontSize: 14 }} />
                            </Box>
                            <Typography sx={{ fontSize: "13px", fontWeight: 600, color: BRAND.ink, whiteSpace: "nowrap" }}>
                              {meta.label}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ ...bodyCellSx, fontWeight: 700, letterSpacing: "0.02em" }}>
                          {node.batchId || node.dispatchId || title}
                        </TableCell>
                        <TableCell sx={{ ...bodyCellSx, color: "#475569", maxWidth: 280 }}>
                          <Typography sx={{ fontSize: "13px" }} noWrap title={lines.join(" · ")}>
                            {node.batchId && node.type !== "milkReception" ? title : lines.join(" · ")}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700, whiteSpace: "nowrap" }}>
                          {nodeQuantity(node)}
                        </TableCell>
                        <TableCell sx={bodyCellSx}>
                          <StatusPill label={statusLabel(node)} tone={statusTone(node.status)} />
                        </TableCell>
                        <TableCell align="right" sx={{ ...bodyCellSx, pr: 3 }}>
                          <RowActions onView={() => setSelectedNode(node)} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ height: 12 }} />
          </Paper>

          {/* Full-screen graph */}
          <Dialog open={graphDialogOpen} onClose={() => setGraphDialogOpen(false)} fullWidth maxWidth="xl">
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, py: 2 }}>
              <Box sx={{ width: 36, height: 36, borderRadius: "10px", bgcolor: "#DBEAFE", color: BRAND.main, display: "grid", placeItems: "center" }}>
                <AccountTreeOutlinedIcon sx={{ fontSize: 18 }} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 700, color: BRAND.ink }}>
                  Lineage · {trace.rootBatch.id}
                </Typography>
                <Legend types={presentTypes} />
              </Box>
              <IconButton
                onClick={() => setGraphDialogOpen(false)}
                aria-label="Close full screen graph"
                size="small"
                sx={{ border: `1px solid ${BRAND.border}`, color: BRAND.ink }}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
            <Divider />
            <Box sx={{ height: "76vh", minHeight: 520, bgcolor: "#F8FAFC" }}>
              <LineageCanvas flow={flow} onNodeClick={setSelectedNode} showMiniMap />
            </Box>
          </Dialog>
        </Box>
      )}

      {/* Node details */}
      {selectedNode && (
        <DetailDialogShell
          open
          onClose={() => setSelectedNode(null)}
          title={`${selectedMeta.label} details`}
          icon={<SelectedIcon />}
        >
          <Box sx={{ display: "flex", gap: 1.5, flexDirection: { xs: "column", sm: "row" } }}>
            <StatTile label="Record" value={nodeText(selectedNode).title || "-"} />
            <StatTile label="Quantity" value={nodeQuantity(selectedNode)} highlight />
            <StatTile
              label="Status"
              value={<StatusPill label={statusLabel(selectedNode)} tone={statusTone(selectedNode.status)} />}
            />
          </Box>
          {nodeDetails(selectedNode).length > 0 && <InfoGrid items={nodeDetails(selectedNode)} />}
          {(neighbours.from.length > 0 || neighbours.to.length > 0) && (
            <InfoGrid
              items={[
                { label: "Comes from", value: neighbours.from.join(", ") || "Start of trace" },
                { label: "Feeds into", value: neighbours.to.join(", ") || "End of trace" },
              ]}
            />
          )}
        </DetailDialogShell>
      )}
    </Box>
  );
}
