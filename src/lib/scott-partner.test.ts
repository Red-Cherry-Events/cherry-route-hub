import { test } from "node:test";
import assert from "node:assert/strict";
import { curatedSponsorsFor, isScottEvent, scottUrl } from "./event-sponsor-overrides";

test("Scott is the first partner for Weekend Warrior, Tour de Addo, PE Plett and GravDuro", () => {
  for (const name of ["Otto1890 Weekend Warrior Grabouw 2027", "Otto1890 Weekend Warrior Lourensford 2027", "M&G Investments Tour de Addo Darlington Dam 2027", "M&G Investments Tour de Addo Nyathi 2027", "M&G PE Plett 2027", "GravDuro 2027"]) {
    assert.equal(curatedSponsorsFor(name)?.partners[0]?.name, "Scott Sports", name);
    assert.equal(isScottEvent(name), true, name);
  }
});

test("GravDuro set has Westvaal Somerset West Isuzu as title with Scott and Cycle Lab", () => {
  const set = curatedSponsorsFor("GravDuro 2027");
  assert.equal(set?.title.name, "Westvaal Somerset West Isuzu");
  assert.deepEqual(set?.partners.map((p) => p.name), ["Scott Sports", "Cycle Lab"]);
});

test("other events get no Scott placements", () => {
  for (const name of ["Inner City Enduro 2026", "JBFE Sea to Sea South 2027", "Sabrina Love Beach Walk"]) assert.equal(isScottEvent(name), false, name);
});

test("Scott links carry the placement in utm_content", () => {
  assert.match(scottUrl("route_badge"), /utm_content=route_badge$/);
  assert.match(scottUrl("event_strip"), /utm_campaign=riderhub_2027&utm_content=event_strip$/);
});
