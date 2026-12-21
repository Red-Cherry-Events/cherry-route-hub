// Event series: a family of events that share one website and one chat scope
// (e.g. every Otto1890 Weekend Warrior). Matching is by name/slug in code, so a
// new event in the series joins automatically with no database change.
// Client-safe: used by the embed script route, the chat UI and the assistant.

export type SeriesEventLike = {
  id: string;
  name?: string | null;
  slug?: string | null;
  location?: string | null;
  event_date?: string | null;
  days?: unknown;
  is_public?: boolean | null;
  event_type?: string | null;
};

export type EventSeries = {
  slug: string;
  name: string;
  shortName: string;
  match: (e: Pick<SeriesEventLike, "name" | "slug">) => boolean;
};

export const EVENT_SERIES: EventSeries[] = [
  {
    slug: "weekend-warrior",
    name: "Otto1890 Weekend Warrior",
    shortName: "Weekend Warrior",
    match: (e) =>
      (e.name ?? "").toLowerCase().includes("weekend warrior") ||
      (e.slug ?? "").toLowerCase().startsWith("weekend-warrior"),
  },
];

export function getSeries(slug: string | null | undefined): EventSeries | null {
  if (!slug) return null;
  return EVENT_SERIES.find((s) => s.slug === slug) ?? null;
}

export function seriesEvents<T extends Pick<SeriesEventLike, "name" | "slug">>(series: EventSeries, events: T[]): T[] {
  return events.filter((e) => series.match(e));
}

/** "Otto1890 Weekend Warrior Grabouw 2027" -> "Grabouw". */
export function seriesEventShortName(series: EventSeries, eventName: string): string {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const short = eventName
    .replace(new RegExp(escape(series.name), "ig"), " ")
    .replace(new RegExp(escape(series.shortName), "ig"), " ")
    .replace(/\b(19|20)\d{2}\b/g, " ")
    .replace(/[\s:|·,-]+/g, " ")
    .trim();
  return short || eventName;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2–4 Apr 2027" from the event's days, else its start date. Empty when unknown. */
export function seriesEventDates(e: Pick<SeriesEventLike, "days" | "event_date">): string {
  const dayDates = (Array.isArray(e.days) ? e.days : [])
    .map((d) => (d && typeof d === "object" ? String((d as { date?: unknown }).date ?? "") : ""))
    .filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d))
    .map((d) => d.slice(0, 10))
    .sort();
  const first = dayDates[0] ?? (e.event_date && /^\d{4}-\d{2}-\d{2}/.test(e.event_date) ? e.event_date.slice(0, 10) : "");
  if (!first) return "";
  const last = dayDates[dayDates.length - 1] ?? first;
  const part = (iso: string) => ({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });
  const a = part(first);
  const b = part(last);
  const mon = (m: number) => MONTHS[m - 1] ?? "";
  if (first === last) return `${a.d} ${mon(a.m)} ${a.y}`;
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${mon(a.m)} ${a.y}`;
  if (a.y === b.y) return `${a.d} ${mon(a.m)} – ${b.d} ${mon(b.m)} ${b.y}`;
  return `${a.d} ${mon(a.m)} ${a.y} – ${b.d} ${mon(b.m)} ${b.y}`;
}

/**
 * Private rentals and private bookings are never shown to the public. Staff
 * and people entered in the event (`allowedIds`) still see them.
 */
export function isPublicBotEvent(e: Pick<SeriesEventLike, "is_public" | "event_type">): boolean {
  return e.is_public !== false && e.event_type !== "rental" && e.event_type !== "private";
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "what", "when", "where", "how", "does", "did", "are", "was",
  "you", "your", "our", "this", "that", "from", "into", "have", "has", "can", "will", "about",
  "event", "events", "red", "cherry", "ride", "rider", "there", "please", "tell", "need",
]);

/** Words that appear in event names but do not identify an event on their own. */
const GENERIC_NAME_WORDS = new Set([
  "tour", "challenge", "summer", "winter", "weekend", "race", "trail", "run", "walk", "best", "south", "north",
  "east", "west", "city", "inner", "sea", "group", "camp", "love", "kids", "bike", "mtb", "powered", "investments",
  "international", "discovery", "beach", "forest", "classic", "festival", "day",
]);

export function questionTokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function words(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
}

/** Loose score used by the global assistant: name, location and slug all count. */
export function looseEventScore(question: string, e: SeriesEventLike): number {
  const qt = questionTokens(question);
  const hay = questionTokens(`${e.name ?? ""} ${e.location ?? ""} ${e.slug ?? ""}`);
  let score = 0;
  for (const t of qt) if (hay.some((h) => h.includes(t) || t.includes(h))) score += 2;
  return score;
}

/**
 * True only when the question really names the event ("GravDuro", "PE Plett",
 * "Tour de Addo", "Sabrina Love", "Sea to Sea"). Location never counts, and
 * neither do words shared with the home series (`ignore`), so "Grabouw" or
 * "Somerset West" on the Weekend Warrior site never pulls in another event.
 */
export function questionNamesEvent(question: string, e: SeriesEventLike, ignore: Set<string> = new Set()): boolean {
  const q = words(question);
  const qSet = new Set(q);
  const qText = ` ${q.join(" ")} `;
  const nameWords = words(`${e.name ?? ""}`).filter((w) => !/^\d+$/.test(w));
  const slugWords = words(`${e.slug ?? ""}`.replace(/-/g, " ")).filter((w) => !/^\d+$/.test(w));
  const distinctive = (w: string) => w.length > 3 && !STOP_WORDS.has(w) && !GENERIC_NAME_WORDS.has(w) && !ignore.has(w);
  for (const w of [...nameWords, ...slugWords]) if (distinctive(w) && qSet.has(w)) return true;
  // Names made of ordinary words ("Sea to Sea", "Tour de Addo") match as a phrase.
  for (let i = 0; i < nameWords.length - 1; i++) {
    const a = nameWords[i] ?? "";
    const b = nameWords[i + 1] ?? "";
    if (a.length + b.length < 5) continue;
    if (STOP_WORDS.has(a) && STOP_WORDS.has(b)) continue;
    if (ignore.has(a) && ignore.has(b)) continue;
    if (qText.includes(` ${a} ${b} `)) return true;
  }
  return false;
}

export type SeriesFocus<T> = {
  /** Events of the series, in the order given. */
  home: T[];
  /** Every other event. */
  others: T[];
  /** Series events to answer about. Never contains an event outside the series. */
  focus: T[];
  /** Events outside the series that the question names outright. */
  named: T[];
};

/**
 * Works out which events a question on a series website is about. The focus
 * always stays inside the series: the picked event, else the series events the
 * question mentions, else all of them (the person's own entries first). There
 * is deliberately no "next upcoming Red Cherry event" fallback.
 */
export function pickSeriesFocus<T extends SeriesEventLike>(opts: {
  series: EventSeries;
  events: T[];
  question: string;
  focusEventId?: string | null;
  myEventIds?: Set<string>;
}): SeriesFocus<T> {
  const { series, events, question } = opts;
  const home = seriesEvents(series, events);
  const homeIds = new Set(home.map((e) => e.id));
  const others = events.filter((e) => !homeIds.has(e.id));

  const ignore = new Set<string>();
  for (const e of home) for (const w of words(`${e.name ?? ""} ${e.location ?? ""}`)) ignore.add(w);
  const named = others.filter((e) => questionNamesEvent(question, e, ignore)).slice(0, 2);

  const picked = opts.focusEventId ? home.find((e) => e.id === opts.focusEventId) : undefined;
  const qt = questionTokens(question);
  const mentioned = home.filter((e) => {
    const hay = questionTokens(`${seriesEventShortName(series, e.name ?? "")} ${e.location ?? ""}`);
    return qt.some((t) => hay.some((h) => h === t || (t.length > 4 && h.includes(t)) || (h.length > 4 && t.includes(h))));
  });
  // A question that names one series event beats the earlier pick; one that
  // names several (or a shared place) keeps the pick.
  const single = mentioned.length === 1 ? mentioned[0] : undefined;

  let focus: T[];
  if (single) focus = [single];
  else if (picked) focus = [picked];
  else if (mentioned.length) focus = mentioned;
  else {
    const mine = opts.myEventIds ?? new Set<string>();
    focus = [...home.filter((e) => mine.has(e.id)), ...home.filter((e) => !mine.has(e.id))].slice(0, 4);
  }
  return { home, others, focus, named };
}
