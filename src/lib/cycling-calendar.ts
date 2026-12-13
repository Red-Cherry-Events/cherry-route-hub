// Red Cherry Events cycling calendar for the follow-up email that GravDuro
// website sign-ups get a few days after they join. Pure helpers (tested): which
// events count as cycling, which are still to come, and how they're labelled.
// The list is worked out when each email is sent, so an event whose start date
// has passed never appears.

export interface CalendarSourceEvent {
  id: string
  name: string
  discipline: string | null
  event_type: string | null
  event_date: string | null
  days: unknown
  location: string | null
  lifecycle: string | null
  is_public: boolean | null
  is_review_event: boolean | null
  is_unlisted?: boolean | null
  dates_tbc: boolean | null
  website_url: string | null
  entry_ninja_url: string | null
}

export interface CalendarItem {
  id: string
  name: string
  /** e.g. "17–21 Feb" or "30 May" */
  dates: string
  /** Day part for the date tile, e.g. "17–21" */
  day: string
  /** Month part for the date tile, e.g. "FEB" */
  month: string
  discipline: string
  location: string | null
  websiteUrl: string | null
  enterUrl: string | null
  datesTbc: boolean
  /** True for the event the reader signed up for. */
  current: boolean
  start: string
}

const CYCLING = /(mountain\s*bik|\bmtb\b|gravel|cycl|road\s*bik|e-?bike|stage\s*rac)/i
const NOT_CYCLING = /(motor|\bmoto\b|dirt\s*bike|adventure\s*bik|rally|surf|run\b|walk|ski\b|infrastructure|rental)/i

export function isCyclingEvent(e: Pick<CalendarSourceEvent, 'discipline' | 'event_type'>) {
  if (e.event_type && e.event_type !== 'race') return false
  const d = String(e.discipline ?? '')
  return CYCLING.test(d) && !NOT_CYCLING.test(d)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** SAST calendar date (YYYY-MM-DD) of a timestamp. */
export function sastDay(iso: string | Date) {
  const t = typeof iso === 'string' ? new Date(iso) : iso
  return new Date(t.getTime() + 2 * 3600_000).toISOString().slice(0, 10)
}

/** First and last riding/registration day, from `days` when present, otherwise event_date. */
export function eventSpan(e: Pick<CalendarSourceEvent, 'days' | 'event_date'>): { start: string; end: string } | null {
  const fromDays = (Array.isArray(e.days) ? e.days : [])
    .map((d: any) => String(d?.date ?? ''))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
  const base = e.event_date ? sastDay(e.event_date) : null
  const start = [fromDays[0], base].filter(Boolean).sort()[0] as string | undefined
  if (!start) return null
  const end = fromDays.length ? fromDays[fromDays.length - 1]! : start
  return { start, end: end < start ? start : end }
}

function dayMonth(d: string) {
  return { day: String(Number(d.slice(8, 10))), month: MONTHS[Number(d.slice(5, 7)) - 1]! }
}

export function formatSpan(start: string, end: string) {
  const a = dayMonth(start)
  const b = dayMonth(end)
  if (start === end) return { dates: `${a.day} ${a.month}`, day: a.day, month: a.month }
  if (a.month === b.month) return { dates: `${a.day}–${b.day} ${a.month}`, day: `${a.day}–${b.day}`, month: a.month }
  return { dates: `${a.day} ${a.month} – ${b.day} ${b.month}`, day: `${a.day}–${b.day}`, month: `${a.month}–${b.month}` }
}

/** "Otto1890 Weekend Warrior Grabouw 2027" -> "Otto1890 Weekend Warrior Grabouw" (the heading already says the year). */
export function calendarName(name: string, year: number) {
  return name
    .replace(new RegExp(`\\s*\\b${year}\\b`), '')
    .replace(/\s*\|\s*/g, ' | ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function disciplineLabel(d: string | null) {
  const s = String(d ?? '').trim()
  if (/stage\s*rac/i.test(s)) return 'Stage race'
  if (/^mountain\s*bike$/i.test(s)) return 'Mountain bike'
  if (!s) return 'Cycling'
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
}

/**
 * The cycling events still to come in `year`, in date order. An event drops off
 * the list on its start day (SAST), so nothing that has started or finished is shown.
 */
export function buildCyclingCalendar(
  events: CalendarSourceEvent[],
  opts: { year: number; now: Date; currentEventId?: string | null },
): CalendarItem[] {
  const today = sastDay(opts.now)
  const items: CalendarItem[] = []
  for (const e of events) {
    if (e.lifecycle !== 'published' || e.is_public === false || e.is_review_event || e.is_unlisted) continue
    if (!isCyclingEvent(e)) continue
    const span = eventSpan(e)
    if (!span) continue
    if (Number(span.start.slice(0, 4)) !== opts.year) continue
    if (span.start <= today) continue
    const f = formatSpan(span.start, span.end)
    items.push({
      id: e.id,
      name: calendarName(e.name, opts.year),
      dates: e.dates_tbc ? `${dayMonth(span.start).month} (date to be confirmed)` : f.dates,
      day: e.dates_tbc ? 'TBC' : f.day,
      month: e.dates_tbc ? dayMonth(span.start).month : f.month,
      discipline: disciplineLabel(e.discipline),
      location: e.location?.trim() || null,
      websiteUrl: /^https:\/\//i.test(e.website_url ?? '') ? e.website_url : null,
      enterUrl: /^https:\/\//i.test(e.entry_ninja_url ?? '') ? e.entry_ninja_url : null,
      datesTbc: !!e.dates_tbc,
      current: !!opts.currentEventId && e.id === opts.currentEventId,
      start: span.start,
    })
  }
  return items.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
}
