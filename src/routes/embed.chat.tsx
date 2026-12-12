import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { EmbeddedAssistant } from "@/components/embedded-assistant";
import { supabase } from "@/integrations/supabase/client";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/embed/chat")({
  validateSearch: (search: Record<string, unknown>): { event?: string; theme?: "pep" | "gravduro" } => ({
    ...(typeof search["event"] === "string" && UUID_RE.test(search["event"]) ? { event: search["event"] } : {}),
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
  const { event: eventId, theme } = Route.useSearch();
  const q = useQuery({
    queryKey: ["embed-chat-event", eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const { data } = await supabase.from("events").select("id, name").eq("id", eventId!).maybeSingle();
      return data ?? null;
    },
  });
  if (eventId && q.isLoading) {
    return <div className="grid h-[100dvh] place-items-center bg-background text-sm text-ink-soft">Loading assistant…</div>;
  }
  const event = eventId && q.data ? { id: q.data.id, name: q.data.name } : undefined;
  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-background">
      <EmbeddedAssistant event={event} embedded theme={theme} />
    </div>
  );
}
