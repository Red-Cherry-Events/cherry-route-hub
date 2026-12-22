import { ogImageMeta, appOgImageUrl, OG_SITE } from "@/lib/og";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ChevronRight, Image as ImageIcon } from "lucide-react";
import { PageHeader } from "@/components/ui-bits";
import { EventLogo } from "@/components/event-logo";
import { useAdminStore } from "@/lib/store";
import { useHydratedStore } from "@/lib/use-hydrated-store";
import { groupSpectateEvents } from "@/lib/spectate-groups";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      ...ogImageMeta(appOgImageUrl("Event photos", "Photos from our event days"), "Red Cherry Events photos"),
      { title: "Event photos — Red Cherry Events" },
      { name: "description", content: "Photos from Red Cherry event days." },
      { property: "og:title", content: "Event photos — Red Cherry Events" },
      { property: "og:description", content: "Photos from Red Cherry event days." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${OG_SITE}/gallery` },
    ],
    links: [{ rel: "canonical", href: `${OG_SITE}/gallery` }],
  }),
  component: Gallery,
});

/**
 * Photo albums live on each event's Photos tab, so this page is the way in:
 * this year's finished events, most recent first, each opening its album.
 */
function Gallery() {
  const hydrated = useHydratedStore();
  const events = useAdminStore((s) => s.events);
  const past = useMemo(() => groupSpectateEvents(events).past, [events]);

  return (
    <div>
      <PageHeader title="Event photos" subtitle="Pick an event to open its album" />
      <ul className="grid grid-cols-1 gap-2 px-5 py-5 lg:grid-cols-2">
        {!hydrated && past.length === 0
          ? [0, 1, 2].map((i) => <li key={i} className="h-16 animate-pulse rounded-2xl bg-card ring-1 ring-border" />)
          : null}
        {hydrated && past.length === 0 ? (
          <li className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
            <ImageIcon className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-2 text-sm text-ink-soft">Photos appear here after each event.</p>
          </li>
        ) : null}
        {past.map((e) => (
          <li key={e.id} className="min-w-0">
            <Link
              to="/my-events/$eventId"
              params={{ eventId: e.id }}
              search={{ tab: "photos" }}
              className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-border transition-transform active:scale-[0.99]"
            >
              {e.logoUrl ? (
                <EventLogo src={e.logoUrl} name={e.name} size="sm" />
              ) : (
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-cherry-deep">
                  <ImageIcon className="h-5 w-5" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink">{e.name}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                  {new Date(e.date).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                  {e.location ? ` · ${e.location}` : ""}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
