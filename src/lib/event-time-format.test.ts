import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatTime } from "./mock-data";

describe("event date and time labels", () => {
  it("shows the start in South African time, not UTC", () => {
    assert.equal(formatTime("2026-12-29T05:00:00Z"), "07:00");
    assert.equal(formatTime("2026-12-30T04:30:00Z"), "06:30");
  });
  it("keeps the South African calendar day", () => {
    assert.match(formatDate("2026-12-28T22:30:00Z"), /29/);
  });
});
