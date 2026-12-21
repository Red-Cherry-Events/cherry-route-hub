import { Link } from "@tanstack/react-router";
import { Radio, Trophy } from "lucide-react";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Race week runs from 7 days before the event starts until the end of its
 * last day (multi-day events use the days array length).
 */
export function isRaceWeek(
  eventDate: string | null | undefined,
  days?: unknown,
  now: number = Date.now(),
): boolean {
  if (!eventDate) return false;
  const start = new Date(eventDate).getTime();
  if (!Number.isFinite(start)) return false;
  const extraDays = Array.isArray(days) && days.length > 0 ? days.length - 1 : 0;
  const end = start + extraDays * DAY_MS + DAY_MS; // through the last day
  return now >= start - 7 * DAY_MS && now <= end;
}

/**
 * Race-week module: pushes riders and spectators to the live tracking and
 * results page. Shown on the home screen and the event page during race week.
 */
export function RaceWeekBanner({
  eventId,
  eventName,
  eventDate,
  days,
}: {
  eventId: string;
  eventName: string;
  eventDate: string | null | undefined;
  days?: unknown;
}) {
  if (!isRaceWeek(eventDate, days)) return null;
  const start = new Date(eventDate!).getTime();
  const started = Date.now() >= start;

  return (
    <Link
      to="/spectate/$eventId"
      params={{ eventId }}
      className="block rounded-2xl border border-cherry/30 bg-cherry/5 p-4 shadow-sm transition active:scale-[0.99]"
      data-track-action="race_week_banner"
    >
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cherry text-white">
          <Radio className="h-5 w-5" />
          {started ? (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-pulse rounded-full bg-green-500 ring-2 ring-card" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-cherry">
            {started ? "Live now" : "Race week"}
          </p>
          <p className="line-clamp-2 font-display text-sm font-bold leading-snug text-ink">
            {eventName}
          </p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {started
              ? "Follow riders on the map and see results as they come in."
              : "Follow your riders and see results here on race day."}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-full bg-cherry px-3 py-1.5 text-xs font-semibold text-white">
          <Trophy className="h-3.5 w-3.5" />
          Track
        </div>
      </div>
    </Link>
  );
}

type RaceWeekEvent = { id: string; name: string; date: string; days?: unknown };

/** "Series 2026: Trail Run" -> series "Series 2026", part "Trail Run". */
function splitSeries(name: string): { series: string; part: string | null } {
  const i = name.indexOf(":");
  if (i < 4 || i >= name.length - 2) return { series: name.trim(), part: null };
  return { series: name.slice(0, i).trim(), part: name.slice(i + 1).trim() };
}

/**
 * Events that are days of one series ("Sabrina Love Summer Challenge 2026: ...")
 * are grouped, so the home screen shows one race-week card per series instead of
 * a stack of cards whose names all truncate to the same text.
 */
export function groupRaceWeekEvents<T extends RaceWeekEvent>(events: T[]): { series: string; events: T[] }[] {
  const groups: { series: string; events: T[] }[] = [];
  for (const e of events) {
    const { series, part } = splitSeries(e.name);
    const g = part ? groups.find((x) => x.series === series && x.events.length > 0 && splitSeries(x.events[0].name).part) : undefined;
    if (g) g.events.push(e);
    else groups.push({ series: part ? series : e.name, events: [e] });
  }
  return groups;
}

/** One race-week card for a multi-event series, with a tracking link per event. */
export function RaceWeekGroup({ series, events }: { series: string; events: RaceWeekEvent[] }) {
  const now = Date.now();
  const anyStarted = events.some((e) => now >= new Date(e.date).getTime());
  return (
    <div className="rounded-2xl border border-cherry/30 bg-cherry/5 p-4 shadow-sm" data-section="race_week_group">
      <div className="flex items-center gap-3">
        <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cherry text-white">
          <Radio className="h-5 w-5" />
          {anyStarted ? (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-pulse rounded-full bg-green-500 ring-2 ring-card" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-cherry">
            {anyStarted ? "Live now" : "Race week"}
          </p>
          <p className="line-clamp-2 font-display text-sm font-bold leading-snug text-ink">{series}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-soft">Pick an event to follow riders and see results.</p>
      <ul className="mt-2 grid grid-cols-1 gap-1.5">
        {events.map((e) => {
          const day = new Date(e.date).toLocaleDateString("en-ZA", {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: "Africa/Johannesburg",
          });
          return (
            <li key={e.id} className="min-w-0">
              <Link
                to="/spectate/$eventId"
                params={{ eventId: e.id }}
                data-track-action="race_week_banner"
                className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 ring-1 ring-border transition active:scale-[0.99]"
              >
                <span className="w-[4.5rem] shrink-0 text-[11px] font-bold text-cherry">{day}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                  {splitSeries(e.name).part ?? e.name}
                </span>
                <Trophy className="h-3.5 w-3.5 shrink-0 text-cherry" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
