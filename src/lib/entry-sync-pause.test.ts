import { test } from "node:test";
import assert from "node:assert/strict";
import { isSyncPaused, syncPauseLabel } from "./entry-sync-pause";

// Shaun, 29 Nov 2026: "Don't sync ice again today." The scheduled Entry Ninja
// refresh runs again at 16:00 and 20:00 SAST, so ICE's pause must outlast both.
const ICE_PAUSE_END = "2026-11-29T22:00:00+00:00"; // 30 Nov 00:00 SAST

test("a pause in force blocks the sync", () => {
  const at1208SAST = Date.parse("2026-11-29T10:08:00+00:00");
  assert.equal(isSyncPaused({ sync_paused_until: ICE_PAUSE_END }, at1208SAST), true);
});

test("the 16:00 and 20:00 SAST refreshes both fall inside the pause", () => {
  assert.equal(isSyncPaused({ sync_paused_until: ICE_PAUSE_END }, Date.parse("2026-11-29T14:00:00+00:00")), true);
  assert.equal(isSyncPaused({ sync_paused_until: ICE_PAUSE_END }, Date.parse("2026-11-29T18:00:00+00:00")), true);
});

test("the pause is over once the next day's refresh runs", () => {
  assert.equal(isSyncPaused({ sync_paused_until: ICE_PAUSE_END }, Date.parse("2026-11-30T04:00:00+00:00")), false);
});

test("no pause means the sync runs as normal", () => {
  const now = Date.parse("2026-11-29T10:08:00+00:00");
  assert.equal(isSyncPaused({ sync_paused_until: null }, now), false);
  assert.equal(isSyncPaused({}, now), false);
  assert.equal(isSyncPaused(undefined, now), false);
});

test("a past or unreadable pause never blocks a sync", () => {
  const now = Date.parse("2026-11-29T10:08:00+00:00");
  assert.equal(isSyncPaused({ sync_paused_until: "2026-11-28T22:00:00+00:00" }, now), false);
  assert.equal(isSyncPaused({ sync_paused_until: "not a date" }, now), false);
});

test("the admin message names the pause end in South African time", () => {
  assert.match(syncPauseLabel({ sync_paused_until: ICE_PAUSE_END }) ?? "", /30 Nov 2026/);
  assert.equal(syncPauseLabel({ sync_paused_until: null }), null);
});
