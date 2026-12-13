import { lazy, Suspense, useCallback, useState } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ExternalLink, LocateFixed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RouteMap } from "@/components/route-map";
import { InstallAppPrompt } from "@/components/install-app-prompt";
import { BrandMark } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { OG_SITE, ogImageMeta } from "@/lib/og";
import privatePreview from "@/assets/og/nerinakloof-private-preview.jpg.asset.json";
import type { Event, EventRoute } from "@/lib/mock-data";

const PrivateRouteFollow = lazy(() => import("@/components/private-route-follow"));
const RUN_GUIDE_URL = "https://michelle-zoe-jonkershoek.vercel.app";

export const Route = createFileRoute("/run/$slug")({
  loader: async ({ params }) => {
    const { data, error } = await supabase
      .from("events")
      .select("id, slug, name, discipline, event_date, location, distance_km, description, hero_color, days, dates_tbc, is_unlisted, is_public, is_review_event")
      .eq("slug", params.slug)
      .eq("is_unlisted", true)
      .eq("is_public", false)
      .eq("is_review_event", false)
      .eq("event_type", "private")
      .maybeSingle();
    if (error || !data) throw notFound();
    return { event: data };
  },
  head: ({ loaderData, params }) => {
    const event = loaderData?.event;
    const title = event ? `${event.name} · Private route` : "Private route · Rider Hub";
    const description = "Michelle and Zoe’s private Nerinakloof trail route, with route notes and optional on-device position guidance.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex,nofollow,noarchive" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${OG_SITE}/run/${params.slug}` },
        ...ogImageMeta(new URL(privatePreview.url, OG_SITE).href, "Nerinakloof Vert 15K private route"),
      ],
      links: [{ rel: "canonical", href: `${OG_SITE}/run/${params.slug}` }],
    };
  },
  component: PrivateRoutePage,
  notFoundComponent: () => (
    <main className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Route not found</h1>
        <p className="mt-2 text-sm text-ink-soft">Check that you opened the complete private link.</p>
      </div>
    </main>
  ),
});

function PrivateRoutePage() {
  const { event } = Route.useLoaderData();
  const [followOpen, setFollowOpen] = useState(false);
  const closeFollow = useCallback(() => setFollowOpen(false), []);
  const days = event.days as unknown as Event["days"];
  const route = days?.[0]?.routes?.[0] as EventRoute | undefined;
  const mapEvent = {
    id: event.id,
    externalId: null,
    slug: event.slug,
    name: event.name,
    discipline: event.discipline,
    date: event.event_date,
    datesTbc: event.dates_tbc,
    location: event.location,
    distanceKm: event.distance_km,
    status: "upcoming",
    lifecycle: "published",
    heroColor: event.hero_color ?? "from-slate-700 to-slate-900",
    description: event.description ?? "",
    schedule: [],
    mapQuery: event.location,
    entered: false,
    days,
    spectatorMode: false,
    isUnlisted: true,
  } satisfies Event;

  return (
    <main className="flex h-[100dvh] flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-card px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
          <BrandMark size={38} />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-soft">Private route · Jonkershoek</p>
            <h1 className="truncate font-display text-sm font-bold text-ink sm:text-base">Nerinakloof Vert 15K</h1>
          </div>
          {route ? (
            <Button type="button" size="sm" className="shrink-0" onClick={() => setFollowOpen(true)}>
              <LocateFixed className="h-4 w-4" />
              <span className="hidden sm:inline">Follow route – show me on the map</span>
              <span className="sm:hidden">Show my dot</span>
            </Button>
          ) : null}
        </div>
      </header>

      <div className="relative isolate z-0 min-h-0 flex-1">
        <RouteMap event={mapEvent} height="100%" showToggles={false} showStats={false} />
      </div>

      <footer className="shrink-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto w-full max-w-4xl px-4 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-ink">15.8 km · about 1,100 m climbing · stick together</p>
            <a href={RUN_GUIDE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-cherry">Full run guide <ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
          <details className="mt-1 text-xs text-ink-soft">
            <summary className="cursor-pointer font-semibold text-ink">Route notes, permits and gate hours</summary>
            <p className="mt-2 leading-relaxed">{event.description}</p>
          </details>
        </div>
      </footer>

      <InstallAppPrompt
        allowSignedOut
        storageKey="rce.install-prompt-jonkershoek-mz-dismissed-at"
        continueLabel="Continue in browser"
        description="Keep the route and your position handy on the mountain."
      />
      {followOpen && route ? (
        <Suspense fallback={<div className="fixed inset-0 z-[1200] grid place-items-center bg-background text-sm font-semibold text-ink">Opening follow mode…</div>}>
          <PrivateRouteFollow route={route} onClose={closeFollow} />
        </Suspense>
      ) : null}
    </main>
  );
}
