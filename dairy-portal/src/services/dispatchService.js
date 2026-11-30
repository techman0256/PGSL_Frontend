import api from "../api/axios";
import endpoints from "../api/endpoints";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatDisplayTime,
  plantDateTimeToISOString,
} from "../utils/dateTime";

const formatDispatchDateTime = (dispatch) => {
  const timestamp = dispatch.dispatchDate || dispatch.createdAt;
  const dateTime = formatDisplayDateTime(timestamp);
  if (!dateTime || dateTime === "-") return dispatch.dateTime || "";

  const [, timestampTime] = dateTime.split(", ");
  const time = dispatch.dispatchTime
    ? formatDisplayTime(dispatch.dispatchTime)
    : timestampTime;

  return time ? `${formatDisplayDate(timestamp)} · ${time}` : dateTime;
};

const normalizeDispatch = (dispatch) => ({
  ...dispatch,
  id: dispatch._id || dispatch.id,
  dateTime: formatDispatchDateTime(dispatch),
});

export const getDispatches = async () => {
  const response = await api.get(endpoints.dispatches);
  const data = response.data?.data ?? response.data;
  const dispatches = data?.dispatches ?? data;

  if (!Array.isArray(dispatches)) {
    throw new Error("The dispatch response did not contain a dispatch list.");
  }

  return {
    data: dispatches.map(normalizeDispatch),
    backendPersisted: true,
  };
};

export const getAvailableProductsForDispatch = async () => {
  const response = await api.get(`${endpoints.dispatches}/available-products`);
  const data = response.data?.data ?? response.data;
  return data?.products ?? data;
};

export const createDispatch = async (dispatchData) => {
  const dispatchDate = plantDateTimeToISOString(dispatchData.dispatchDateTime);

  const response = await api.post(endpoints.dispatches, {
    product: dispatchData.product,
    processingBatchId: dispatchData.processingBatchId,
    quantity: Number(dispatchData.quantity),
    unit: dispatchData.unit,
    customer: dispatchData.customer.trim(),
    channel: dispatchData.channel,
    dispatchDate,
    dispatchTime: dispatchData.dispatchDateTime.slice(11, 16),
  });
  const data = response.data?.data ?? response.data;

  return {
    data: normalizeDispatch(data?.dispatch ?? data),
    backendPersisted: true,
  };
};

export const deleteDispatch = async (id) => {
  const response = await api.delete(`${endpoints.dispatches}/${encodeURIComponent(id)}`);
  return { data: response.data, backendPersisted: true };
};
