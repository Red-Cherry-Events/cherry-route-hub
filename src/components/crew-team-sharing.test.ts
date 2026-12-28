import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function source(name: string) {
  return readFileSync(fileURLToPath(new URL(name, import.meta.url)), "utf8");
}

describe("crew field links can share with the team", () => {
  const map = source("./live-tracking-map-inner.tsx");
  const fns = source("../lib/crew-field-link.functions.ts");

  it("shows the sharing control to field-link holders as well as signed-in crew", () => {
    assert.match(map, /const shareAllowed = Boolean\(crewTools\) && inRaceLocationWindow/);
    assert.doesNotMatch(map, /const shareAllowed = !fieldToken/);
  });

  it("keeps field-link sharing off until the visitor opts in", () => {
    assert.match(map, /setSharing\(fieldToken \? saved === "1" : saved !== "0"\)/);
  });

  it("writes a field-link location only after token and race-window checks", () => {
    const start = fns.indexOf("export const shareTeamLocationField");
    const end = fns.indexOf("export const shareTeamLocationCrew", start);
    const field = fns.slice(start, end);
    assert.match(field, /await verify\(data\.eventId, data\.token\)/);
    assert.match(field, /inRaceLocationWindow\(ev\.event_date, ev\.days\)/);
    assert.match(field, /return writeLoc\(data\)/);
    assert.doesNotMatch(field, /limited to admins/);
  });
});
