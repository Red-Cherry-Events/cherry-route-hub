// Pure, browser-safe helper: an event's Entry Ninja sync can be paused for a
// while so today's roster stays exactly as the team last left it.
export type SyncPauseRow = { sync_paused_until?: string | null };

/** True while a pause is still in force (its end time is in the future). */
export function isSyncPaused(row: SyncPauseRow | null | undefined, nowMs: number): boolean {
  const until = row?.sync_paused_until;
  if (!until) return false;
  const ms = Date.parse(until);
  if (Number.isNaN(ms)) return false;
  return ms > nowMs;
}

/** When the pause ends, in South African time, for admin-facing messages. */
export function syncPauseLabel(row: SyncPauseRow): string | null {
  const until = row?.sync_paused_until;
  if (!until) return null;
  const ms = Date.parse(until);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toLocaleString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
