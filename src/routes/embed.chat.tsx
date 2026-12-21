import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { EmbeddedAssistant } from "@/components/embedded-assistant";
import { supabase } from "@/integrations/supabase/client";
import { getSeries, isPublicBotEvent, seriesEvents } from "@/lib/event-series";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/embed/chat")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { event?: string; theme?: "pep" | "gravduro"; series?: string; focus?: string } => ({
    ...(typeof search["event"] === "string" && UUID_RE.test(search["event"]) ? { event: search["event"] } : {}),
    ...(typeof search["series"] === "string" && getSeries(search["series"]) ? { series: search["series"] } : {}),
    ...(typeof search["focus"] === "string" && UUID_RE.test(search["focus"]) ? { focus: search["focus"] } : {}),
    ...(search["theme"] === "pep" || search["theme"] === "gravduro" ? { theme: search["theme"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Red Cherry Assistant" },
      {
        name: "description",
        content: "Ask the Red Cherry assistant about events, entries and the Rider Hub.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Red Cherry Assistant" },
      {
        property: "og:description",
        content: "Ask the Red Cherry assistant about events, entries and the Rider Hub.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatEmbed,
});

function ChatEmbed() {
  const { event: eventId, theme, series: seriesParam, focus } = Route.useSearch();
  // A single event always wins: that mode is unchanged.
  const seriesSlug = eventId ? undefined : seriesParam;
  const series = getSeries(seriesSlug);
  const q = useQuery({
    queryKey: ["embed-chat-event", eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const { data } = await supabase.from("events").select("id, name").eq("id", eventId!).maybeSingle();
      return data ?? null;
    },
  });
  const seriesQ = useQuery({
    queryKey: ["embed-chat-series", seriesSlug],
    enabled: !!series,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("id, name, event_date, location, slug, days, is_public, event_type")
        .eq("is_review_event", false)
        .eq("is_unlisted", false)
        .neq("lifecycle", "archived")
        .order("event_date", { ascending: true })
        .order("id", { ascending: true })
        .limit(200);
      if (error) throw error;
      return seriesEvents(series!, (data ?? []).filter(isPublicBotEvent)).map((e) => ({
        id: e.id,
        name: e.name,
        event_date: e.event_date,
        location: e.location,
        slug: e.slug,
        days: e.days as unknown,
      }));
    },
  });
  if ((eventId && q.isLoading) || (series && seriesQ.isLoading)) {
    return <div className="grid h-[100dvh] place-items-center bg-background text-sm text-ink-soft">Loading assistant…</div>;
  }
  const event = eventId && q.data ? { id: q.data.id, name: q.data.name } : undefined;
  // If the list fails to load the chat still opens in series mode: typed questions work without the chips.
  const seriesProp = series
    ? { slug: series.slug, name: series.name, shortName: series.shortName, events: seriesQ.data ?? [] }
    : undefined;
  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-background">
      <EmbeddedAssistant event={event} embedded theme={theme} series={event ? undefined : seriesProp} focus={event ? undefined : focus} />
    </div>
  );
}
