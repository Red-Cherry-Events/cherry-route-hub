import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildTimeline, nextOnSchedule, scheduleMinutes } from "./schedule-timeline";

const days = [
  { id: "d1", date: "2026-12-29", label: "Event day", routes: [] },
  { id: "d2", date: "2026-12-30", label: "", routes: [] },
];
const schedule = [
  { dayId: "d1", time: "07:30", label: "25km starts" },
  { dayId: "d1", time: "07:00", label: "E-Bike start" },
  { dayId: "d2", time: "06:30", label: "21km Trail Run" },
  { time: "", label: "Wear pink" },
];
const at = (iso: string) => Date.parse(iso);

describe("schedule timeline", () => {
  it("reads the first time out of a time or a range", () => {
    assert.equal(scheduleMinutes("07:05"), 425);
    assert.equal(scheduleMinutes("14:00–19:00"), 840);
    assert.equal(scheduleMinutes("TBC"), null);
  });

  it("groups by day in time order and keeps loose items", () => {
    const t = buildTimeline(schedule as never, days as never, at("2026-12-20T10:00:00+02:00"));
    assert.deepEqual(t.map((d) => d.label), ["Event day", "Day 2", "General"]);
    assert.deepEqual(t[0].items.map((i) => i.label), ["E-Bike start", "25km starts"]);
  });

  it("marks what has passed and what is next in South African time", () => {
    const t = buildTimeline(schedule as never, days as never, at("2026-12-29T07:10:00+02:00"));
    assert.equal(t[0].isToday, true);
    assert.deepEqual(t[0].items.map((i) => i.state), ["past", "next"]);
    assert.equal(nextOnSchedule(t)?.item.label, "25km starts");
  });

  it("falls back to the first item once everything is over", () => {
    const n = nextOnSchedule(buildTimeline(schedule as never, days as never, at("2027-01-05T07:10:00+02:00")));
    assert.equal(n?.item.label, "E-Bike start");
    assert.equal(n?.upcoming, false);
  });
});
