export const PLANT_TIME_ZONE = "Asia/Kolkata";
const PLANT_UTC_OFFSET = "+05:30";

const getPlantParts = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: PLANT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    hour: values.hour,
    minute: values.minute,
  };
};

const formatCalendarDate = (dateKey) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;

  const [, year, month, day] = match;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))));
};

const formatClock = (hour, minute) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(Date.UTC(2000, 0, 1, Number(hour), Number(minute))));

const isValidDateTimeKey = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;

  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour - 5, minute - 30));
  const parts = getPlantParts(date);
  return parts?.date === value.slice(0, 10) &&
    parts.hour === String(hour).padStart(2, "0") &&
    parts.minute === String(minute).padStart(2, "0");
};

export const getPlantDate = () => getPlantParts(new Date()).date;

export const getPlantTime = () => {
  const parts = getPlantParts(new Date());
  return `${parts.hour}:${parts.minute}`;
};

export const getPlantDateTime = () => `${getPlantDate()}T${getPlantTime()}`;

export const plantDateTimeToISOString = (value) => {
  if (!isValidDateTimeKey(value)) {
    throw new Error("Enter a valid plant date and time.");
  }

  return new Date(`${value}:00${PLANT_UTC_OFFSET}`).toISOString();
};

export const getPlantDateKey = (value) => {
  if (!value) return "";
  if (value instanceof Date || typeof value === "number") {
    return getPlantParts(value)?.date || "";
  }

  const text = String(value);
  const dateOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(text);
  if (dateOnly) return dateOnly[1];

  const dateTime = /^(\d{4}-\d{2}-\d{2})T/.exec(text);
  if (dateTime && !/(Z|[+-]\d{2}:\d{2})$/i.test(text)) return dateTime[1];

  const parts = getPlantParts(text);
  if (parts) return parts.date;

  const readableDate = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(text);
  if (readableDate) {
    const parsed = new Date(`${readableDate[2]} ${readableDate[1]}, ${readableDate[3]} 12:00:00 UTC`);
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
  }

  return "";
};

export const formatDisplayDate = (value) => {
  if (!value) return "-";

  const dateKey = getPlantDateKey(value);
  return dateKey ? formatCalendarDate(dateKey) : String(value);
};

export const formatDisplayTime = (value) => {
  if (!value) return "-";

  const text = String(value);
  const match = /^(\d{2}):(\d{2})/.exec(text);
  if (match && !/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    return formatClock(match[1], match[2]);
  }

  const parts = getPlantParts(value);
  return parts ? formatClock(parts.hour, parts.minute) : text;
};

export const formatDisplayDateTime = (value) => {
  if (!value) return "-";

  const text = value instanceof Date ? value.toISOString() : String(value);
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(text);
  if (!match) return formatDisplayDate(text);

  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/i.test(text);
  if (!hasOffset) {
    return `${formatDisplayDate(match[1])}, ${formatClock(match[2], match[3])}`;
  }

  const parts = getPlantParts(text);
  return parts
    ? `${formatDisplayDate(parts.date)}, ${formatClock(parts.hour, parts.minute)}`
    : text;
};

export const toDateKey = getPlantDateKey;

export const matchesDateFilter = (value, filterDate) =>
  !filterDate || getPlantDateKey(value) === filterDate;
