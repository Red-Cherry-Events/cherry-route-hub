// The Schedule tab: every day of the programme on one page, with what is next
// picked out and what has passed dimmed during the event.
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { EventDay, ScheduleItem } from "@/lib/mock-data";
import { buildTimeline, type TimelineDay } from "@/lib/schedule-timeline";

function dayDate(date: string, long = false): string {
  if (!date) return "";
  const dt = new Date(`${date}T12:00:00+02:00`);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-ZA", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", timeZone: "Africa/Johannesburg" });
}

/** Re-renders every minute so "next" stays right while the page is open. */
export function useTimeline(schedule: ScheduleItem[], days: EventDay[]): TimelineDay[] {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return useMemo(() => buildTimeline(schedule, days, now), [schedule, days, now]);
}

export function EventSchedule({ schedule, days }: { schedule: ScheduleItem[]; days: EventDay[] }) {
  const timeline = useTimeline(schedule, days);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const todayId = timeline.find((d) => d.isToday)?.id;
  // During the event, open on today rather than on day one.
  useEffect(() => {
    if (!todayId || todayId === timeline[0]?.id) return;
    refs.current[todayId]?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayId]);

  if (timeline.length === 0) {
    return (
      <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
        <CalendarDays className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-2 text-sm text-ink-soft">The schedule will be published here closer to the event.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-section="schedule">
      {timeline.length > 1 ? (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Jump to a day">
          {timeline.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => refs.current[d.id]?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
                d.isToday ? "bg-cherry text-white ring-cherry" : "bg-card text-ink-soft ring-border"
              }`}
            >
              {d.isToday ? "Today" : dayDate(d.date) || d.label}
            </button>
          ))}
        </div>
      ) : null}

      {timeline.map((d) => (
        <section
          key={d.id}
          ref={(el) => {
            refs.current[d.id] = el;
          }}
          className="scroll-mt-28 overflow-hidden rounded-2xl bg-card ring-1 ring-border"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-secondary/50 px-4 py-2.5">
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-ink">{dayDate(d.date, true) || d.label}</h2>
              {d.date && d.label ? <p className="truncate text-[11px] text-ink-soft">{d.label}</p> : null}
            </div>
            {d.isToday ? (
              <span className="shrink-0 rounded-full bg-cherry px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Today</span>
            ) : null}
          </header>
          <ol className="divide-y divide-border">
            {d.items.map((it, i) => (
              <li
                key={`${it.time}-${i}`}
                className={`flex gap-3 px-4 py-3 ${it.state === "next" ? "bg-cherry/5" : ""} ${it.state === "past" ? "opacity-55" : ""}`}
              >
                <span className="w-12 shrink-0 pt-0.5 font-display text-sm font-bold tabular-nums text-cherry-deep">{it.time || "–"}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-ink">
                    {it.label}
                    {it.state === "next" ? (
                      <span className="ml-2 inline-block rounded-full bg-cherry px-1.5 py-0.5 align-middle text-[9px] font-bold uppercase tracking-wider text-white">Next</span>
                    ) : null}
                  </p>
                  {it.details ? <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-ink-soft">{it.details}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="text-center text-[11px] text-ink-soft">All times are South African time.</p>
    </div>
  );
}
