import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getSeries,
  isPublicBotEvent,
  pickSeriesFocus,
  seriesEventDates,
  seriesEventShortName,
  seriesEvents,
} from "./event-series";

const GRABOUW = "32d9faaf-daca-4b9a-bbd9-94f188e909be";
const LOURENSFORD = "ec69b12b-3b2e-49a0-814f-990cb4a347af";
const events = [
  { id: "camp", name: "Woodridge International Church Group Camp", slug: null, location: "Rushmere Field, Woodridge College", event_type: "rental", is_public: false },
  { id: "sabrina", name: "Sabrina Love Summer Challenge 2026: MTB & E-Bike", slug: "slsc-2026-mtb-ebike", location: "Kurland Estate, The Crags" },
  { id: "pep", name: "M&G Investments PE PLETT 2027", slug: "mg-pe-plett-2027", location: "St Francis Links Golf Course, St Francis Bay" },
  { id: GRABOUW, name: "Otto1890 Weekend Warrior Grabouw 2027", slug: "weekend-warrior-grabouw-27", location: "Oak Valley Estate, Grabouw, Western Cape" },
  { id: "tda", name: "M&G Investments Tour de Addo 2027 | Best of Darlington Dam", slug: "tda-2027-best-of-darlington", location: "Darlington Rest Camp, Jansenville" },
  { id: "s2s", name: "JBFE Sea to Sea South 2027", slug: "jbfe-sea-to-sea-south-2027", location: "Qolora Mouth" },
  { id: "gravduro", name: "GravDuro powered by Westvaal Somerset West Isuzu 2027", slug: null, location: "Elgin Grabouw Country Club, Grabouw, Western Cape" },
  { id: LOURENSFORD, name: "Otto1890 Weekend Warrior Lourensford 2027", slug: "weekend-warrior-lourensford-27", location: "Lourensford Wine Estate, Somerset West, Western Cape" },
];
const ww = getSeries("weekend-warrior")!;
const ids = (list: { id: string }[]) => list.map((e) => e.id);
const pick = (question: string, extra: { focusEventId?: string; myEventIds?: Set<string> } = {}) =>
  pickSeriesFocus({ series: ww, events, question, ...extra });

describe("event series", () => {
  it("matches Weekend Warrior events by name or slug and nothing else", () => {
    assert.equal(getSeries("nope"), null);
    assert.deepEqual(ids(seriesEvents(ww, events)), [GRABOUW, LOURENSFORD]);
    assert.deepEqual(ids(seriesEvents(ww, [{ id: "x", name: "Autumn Classic", slug: "weekend-warrior-autumn-28" }])), ["x"]);
    assert.equal(seriesEventShortName(ww, "Otto1890 Weekend Warrior Grabouw 2027"), "Grabouw");
  });

  it("formats chip dates from the event days", () => {
    assert.equal(seriesEventDates({ days: [{ date: "2027-04-02" }, { date: "2027-04-03" }, { date: "2027-04-04" }] }), "2–4 Apr 2027");
    assert.equal(seriesEventDates({ days: [], event_date: "2027-10-09T06:00:00+00:00" }), "9 Oct 2027");
    assert.equal(seriesEventDates({ days: [{ date: "2027-03-30" }, { date: "2027-04-01" }] }), "30 Mar – 1 Apr 2027");
  });

  it("never falls back outside the series", () => {
    for (const q of ["What's next?", "When is the next event?", "Where do I park?", "hello"]) {
      const r = pick(q);
      assert.deepEqual(ids(r.focus), [GRABOUW, LOURENSFORD], q);
      assert.deepEqual(r.named, [], q);
    }
  });

  it("uses the picked event, and the one the question names", () => {
    assert.deepEqual(ids(pick("Where do I park?", { focusEventId: LOURENSFORD }).focus), [LOURENSFORD]);
    assert.deepEqual(ids(pick("What time does Grabouw start?", { focusEventId: LOURENSFORD }).focus), [GRABOUW]);
    assert.deepEqual(ids(pick("Is camping at Oak Valley?").focus), [GRABOUW]);
    // A pick outside the series is ignored.
    assert.deepEqual(ids(pick("Where do I park?", { focusEventId: "pep" }).focus), [GRABOUW, LOURENSFORD]);
    // The rider's own entry comes first when nothing else decides it.
    assert.deepEqual(ids(pick("What is my race number?", { myEventIds: new Set([LOURENSFORD]) }).focus), [LOURENSFORD, GRABOUW]);
  });

  it("adds another event only when it is named outright", () => {
    assert.deepEqual(ids(pick("When is GravDuro?").named), ["gravduro"]);
    assert.deepEqual(ids(pick("Tell me about PE Plett").named), ["pep"]);
    assert.deepEqual(ids(pick("How long is the Tour de Addo?").named), ["tda"]);
    assert.deepEqual(ids(pick("is sea to sea full?").named), ["s2s"]);
    assert.deepEqual(ids(pick("What is Sabrina Love?").named), ["sabrina"]);
    // Shared places and ordinary words are not a name match.
    assert.deepEqual(pick("How far is Grabouw from Somerset West?").named, []);
    assert.deepEqual(pick("Is there a summer tour or a camp?").named, []);
    assert.deepEqual(ids(pick("When is GravDuro?").focus), [GRABOUW, LOURENSFORD]);
  });

  it("hides private rentals and bookings from the public", () => {
    assert.deepEqual(ids(events.filter(isPublicBotEvent)).includes("camp"), false);
    assert.equal(isPublicBotEvent({ is_public: false, event_type: "race" }), false);
    assert.equal(isPublicBotEvent({ is_public: true, event_type: "private" }), false);
    assert.equal(isPublicBotEvent({ is_public: true, event_type: "race" }), true);
  });
});
