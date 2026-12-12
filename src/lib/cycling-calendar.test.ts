import test from "node:test";
import assert from "node:assert/strict";
import { buildCyclingCalendar, calendarName, eventSpan, formatSpan, isCyclingEvent, type CalendarSourceEvent } from "./cycling-calendar";

const ev = (o: Partial<CalendarSourceEvent>): CalendarSourceEvent => ({
  id: o.id ?? o.name ?? "x",
  name: "Event 2027",
  discipline: "Mountain Bike",
  event_type: "race",
  event_date: "2027-03-12T06:00:00+00:00",
  days: null,
  location: "Somewhere",
  lifecycle: "published",
  is_public: true,
  is_review_event: false,
  dates_tbc: false,
  website_url: "https://example.co.za",
  entry_ninja_url: "https://entries.redcherryevents.co.za/events/1",
  ...o,
});

test("cycling disciplines are in, motorbike and other sports are out", () => {
  for (const d of ["Mountain Bike", "Gravel", "Cycling", "Stage Racing Event", "MTB & E-Bike", "Road Cycling"])
    assert.equal(isCyclingEvent({ discipline: d, event_type: "race" }), true, d);
  for (const d of ["Motorbike", "Adventure Biking", "Enduro", "Motorcycle Charity Ride", "Urban Adventures", "Trail Run", "Beach Walk & Surf Ski", "Infrastructure", null])
    assert.equal(isCyclingEvent({ discipline: d, event_type: "race" }), false, String(d));
  assert.equal(isCyclingEvent({ discipline: "Mountain Bike", event_type: "rental" }), false);
});

test("span uses the days list when there is one", () => {
  assert.deepEqual(eventSpan({ event_date: "2027-04-03T06:00:00+00:00", days: [{ date: "2027-04-04" }, { date: "2027-04-02" }] }), { start: "2027-04-02", end: "2027-04-04" });
  assert.deepEqual(eventSpan({ event_date: "2027-05-29T22:30:00+00:00", days: null }), { start: "2027-05-30", end: "2027-05-30" });
  assert.equal(eventSpan({ event_date: null, days: [] }), null);
});

test("dates read naturally", () => {
  assert.deepEqual(formatSpan("2027-02-17", "2027-02-21"), { dates: "17–21 Feb", day: "17–21", month: "Feb" });
  assert.deepEqual(formatSpan("2027-05-30", "2027-05-30"), { dates: "30 May", day: "30", month: "May" });
  assert.equal(formatSpan("2027-04-29", "2027-05-02").dates, "29 Apr – 2 May");
});

test("names lose the year", () => {
  assert.equal(calendarName("M&G Investments Tour de Addo 2027 | Best of Nyathi", 2027), "M&G Investments Tour de Addo | Best of Nyathi");
  assert.equal(calendarName("Forest Boogie 2027", 2027), "Forest Boogie");
});

test("only upcoming published public cycling events in the year, in date order", () => {
  const now = new Date("2027-03-12T05:00:00Z"); // 07:00 SAST on 12 March
  const list = buildCyclingCalendar(
    [
      ev({ id: "started-today", event_date: "2027-03-12T06:00:00+00:00" }),
      ev({ id: "past", event_date: "2027-02-17T06:00:00+00:00", days: [{ date: "2027-02-17" }, { date: "2027-02-21" }] }),
      ev({ id: "gravduro", discipline: "Gravel", event_date: "2027-05-30T06:00:00+00:00" }),
      ev({ id: "april", event_date: "2027-04-03T06:00:00+00:00", days: [{ date: "2027-04-02" }, { date: "2027-04-04" }] }),
      ev({ id: "moto", discipline: "Motorbike", event_date: "2027-05-07T06:00:00+00:00" }),
      ev({ id: "next-year", event_date: "2028-02-17T06:00:00+00:00" }),
      ev({ id: "draft", lifecycle: "draft", event_date: "2027-06-01T06:00:00+00:00" }),
      ev({ id: "archived", lifecycle: "archived", event_date: "2027-06-01T06:00:00+00:00" }),
      ev({ id: "private", is_public: false, event_date: "2027-06-01T06:00:00+00:00" }),
      ev({ id: "review", is_review_event: true, event_date: "2027-06-01T06:00:00+00:00" }),
    ],
    { year: 2027, now, currentEventId: "gravduro" },
  );
  assert.deepEqual(list.map((e) => e.id), ["april", "gravduro"]);
  assert.equal(list[1]!.current, true);
  assert.equal(list[0]!.dates, "2–4 Apr");
});

test("an event drops off on its start day, not before", () => {
  const e = [ev({ id: "a", event_date: "2027-05-30T06:00:00+00:00" })];
  assert.equal(buildCyclingCalendar(e, { year: 2027, now: new Date("2027-05-29T21:59:00Z") }).length, 1); // 23:59 SAST the day before
  assert.equal(buildCyclingCalendar(e, { year: 2027, now: new Date("2027-05-29T22:00:00Z") }).length, 0); // 00:00 SAST on the day
});

test("unsafe links are dropped", () => {
  const [item] = buildCyclingCalendar([ev({ website_url: "javascript:alert(1)", entry_ninja_url: "http://x" })], { year: 2027, now: new Date("2027-01-01T00:00:00Z") });
  assert.equal(item!.websiteUrl, null);
  assert.equal(item!.enterUrl, null);
});
