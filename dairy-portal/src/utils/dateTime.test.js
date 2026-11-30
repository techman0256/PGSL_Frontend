import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDisplayDate,
  formatDisplayDateTime,
  getPlantDateKey,
  matchesDateFilter,
  plantDateTimeToISOString,
} from "./dateTime.js";

test("plant wall-clock input is converted to the corresponding UTC instant", () => {
  assert.equal(
    plantDateTimeToISOString("2026-10-07T07:00"),
    "2026-10-07T01:30:00.000Z"
  );
});

test("UTC instants display and filter by the Asia/Kolkata calendar day", () => {
  const timestamp = "2026-10-06T18:30:00.000Z";

  assert.equal(getPlantDateKey(timestamp), "2026-10-07");
  assert.equal(formatDisplayDateTime(timestamp), "07 Oct 2026, 12:00 AM");
  assert.equal(matchesDateFilter(timestamp, "2026-10-07"), true);
});

test("date-only values keep their selected calendar day", () => {
  assert.equal(formatDisplayDate("2026-10-07"), "07 Oct 2026");
  assert.equal(getPlantDateKey("2026-10-07"), "2026-10-07");
});

test("invalid wall-clock dates are rejected", () => {
  assert.throws(
    () => plantDateTimeToISOString("2026-02-31T07:00"),
    /valid plant date and time/
  );
});
