// Turns an event's flat schedule into day groups for the Schedule tab, and
// works out what has passed and what is next. Times are South African time.
import type { EventDay, ScheduleItem } from "@/lib/mock-data";

export type TimelineItem = ScheduleItem & { at: number | null; state: "past" | "next" | "upcoming" };
export type TimelineDay = { id: string; label: string; date: string; isToday: boolean; items: TimelineItem[] };

/** "07:00", "7.30", "14:00–19:00" -> minutes after midnight of the first time, or null. */
export function scheduleMinutes(time: string | null | undefined): number | null {
  const m = /(\d{1,2})[:.h](\d{2})/.exec(time ?? "");
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h > 23 || min > 59 ? null : h * 60 + min;
}

function itemInstant(date: string, time: string | null | undefined): number | null {
  const mins = scheduleMinutes(time);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || mins === null) return null;
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  const t = Date.parse(`${date}T${hh}:${mm}:00+02:00`);
  return Number.isFinite(t) ? t : null;
}

/** Today's date in South Africa as YYYY-MM-DD. */
export function sastDate(now: number): string {
  return new Date(now + 2 * 3_600_000).toISOString().slice(0, 10);
}

export function buildTimeline(schedule: ScheduleItem[], days: EventDay[], now: number = Date.now()): TimelineDay[] {
  const today = sastDate(now);
  const byDay = new Map<string, ScheduleItem[]>();
  for (const item of schedule) {
    const key = item.dayId ?? "";
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }
  const sortByTime = (a: ScheduleItem, b: ScheduleItem) =>
    (scheduleMinutes(a.time) ?? 24 * 60) - (scheduleMinutes(b.time) ?? 24 * 60);
  const known = new Set(days.map((d) => d.id));
  const groups: { id: string; label: string; date: string; items: ScheduleItem[] }[] = days.map((d, i) => ({
    id: d.id,
    label: d.label?.trim() || `Day ${i + 1}`,
    date: d.date ?? "",
    items: byDay.get(d.id) ?? [],
  }));
  // Items filed against a day that no longer exists, or against no day at all.
  const loose = [...byDay.entries()].filter(([k]) => !known.has(k)).flatMap(([, v]) => v);
  if (loose.length) groups.push({ id: "general", label: "General", date: "", items: loose });

  let nextFound = false;
  return groups
    .filter((g) => g.items.length > 0)
    .map((g) => ({
      id: g.id,
      label: g.label,
      date: g.date,
      isToday: g.date === today,
      items: g.items
        .slice()
        .sort(sortByTime)
        .map((it): TimelineItem => {
          const at = itemInstant(g.date, it.time);
          if (at === null) return { ...it, at, state: "upcoming" };
          if (at <= now) return { ...it, at, state: "past" };
          if (!nextFound) {
            nextFound = true;
            return { ...it, at, state: "next" };
          }
          return { ...it, at, state: "upcoming" };
        }),
    }));
}

/** The next thing on the programme, or the first item when nothing is timed in the future. */
export function nextOnSchedule(timeline: TimelineDay[]): { day: TimelineDay; item: TimelineItem; upcoming: boolean } | null {
  for (const day of timeline) {
    const item = day.items.find((i) => i.state === "next");
    if (item) return { day, item, upcoming: true };
  }
  const first = timeline[0];
  return first ? { day: first, item: first.items[0], upcoming: false } : null;
}
