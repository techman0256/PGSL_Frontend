import api from "../api/axios";
import endpoints from "../api/endpoints";
import { createBatch, getBatches, updateBatch } from "./batchApi";
import {
  formatDisplayTime,
  getPlantDateKey,
  plantDateTimeToISOString,
} from "../utils/dateTime";

const toNumber = (value) => {
  if (value && typeof value === "object" && "$numberDecimal" in value) {
    return Number(value.$numberDecimal);
  }
  return Number(value);
};

export const normalizeMilkBatch = (batch) => ({
  ...batch,
  id: batch._id || batch.id,
  batchId: batch.milkBatchId || batch.batchId,
  milkType: (batch.milkType || "").toLowerCase().replace(/^./, (letter) => letter.toUpperCase()),
  quantity: toNumber(batch.quantity),
  date: batch.receivedAt ? getPlantDateKey(batch.receivedAt) : batch.date,
  time: batch.receivedAt ? formatDisplayTime(batch.receivedAt) : batch.time,
  shift: (batch.shift || "").toLowerCase().replace(/^./, (letter) => letter.toUpperCase()),
});

export const getReceptions = async () => ({
  data: await getBatches().then((batches) => batches.map(normalizeMilkBatch)),
  backendPersisted: true,
});

export const createReception = async (receptionData) => {
  const receivedAt = plantDateTimeToISOString(`${receptionData.date}T${receptionData.time}`);

  const batch = await createBatch({
    milkType: receptionData.milkType.toUpperCase(),
    quantity: Number(receptionData.quantity),
    receivedAt,
    date: receptionData.date,
    time: receptionData.time,
    shift: receptionData.shift.toUpperCase(),
  });

  return {
    data: normalizeMilkBatch(batch),
    backendPersisted: true,
  };
};

// Retained for the disabled reception-edit workflow. Corrections currently use delete-and-re-add.
export const updateReception = async ({ id, ...receptionData }) => {
  const batch = await updateBatch(id, {
    milkType: receptionData.milkType.toUpperCase(),
    quantity: Number(receptionData.quantity),
    date: receptionData.date,
    time: receptionData.time,
    shift: receptionData.shift.toUpperCase(),
  });

  return {
    data: normalizeMilkBatch(batch),
    backendPersisted: true,
  };
};

export const deleteReception = async (id) => {
  const response = await api.delete(`${endpoints.milkBatches}/${encodeURIComponent(id)}`);

  return {
    data: response.data,
    backendPersisted: true,
  };
};
