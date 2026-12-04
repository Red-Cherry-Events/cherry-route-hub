import { useEffect, useRef, type ReactNode } from "react";
import { trackAction } from "@/lib/event-analytics";
import { SCOTT_LOGO_URL, SCOTT_NAME, scottUrl } from "@/lib/event-sponsor-overrides";

export type SponsorPlacement = "sponsors" | "event_strip" | "route_badge";

function send(action: "sponsor_logo_impression" | "sponsor_logo_clicked", props: Record<string, string>) {
  trackAction(action, props);
  window.__lovableEvents?.track?.(`project.${action}`, props);
}

/** Sponsor link that logs one impression (half visible for 1s) and every click. */
export function TrackedSponsorLink({
  sponsorName, placement, eventId, href, className, title, children, ariaLabel,
}: {
  sponsorName: string; placement: SponsorPlacement; eventId?: string; href?: string;
  className?: string; title?: string; children: ReactNode; ariaLabel?: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const props = { event_id: eventId ?? "", sponsor_name: sponsorName, placement };
  useEffect(() => {
    const el = ref.current;
    if (!el || !eventId || typeof IntersectionObserver === "undefined") return;
    let timer: number | undefined;
    let done = false;
    const obs = new IntersectionObserver(([e]) => {
      if (done) return;
      if (e?.isIntersecting && e.intersectionRatio >= 0.5) {
        timer ??= window.setTimeout(() => { done = true; send("sponsor_logo_impression", props); obs.disconnect(); }, 1000);
      } else if (timer) { window.clearTimeout(timer); timer = undefined; }
    }, { threshold: [0, 0.5] });
    obs.observe(el);
    return () => { obs.disconnect(); if (timer) window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, sponsorName, placement]);
  return (
    <a ref={ref} href={href} target="_blank" rel="noopener noreferrer sponsored" className={className} title={title}
      aria-label={ariaLabel} onClick={() => { if (eventId) send("sponsor_logo_clicked", props); }}>
      {children}
    </a>
  );
}

export function ScottBikeStrip({ eventId }: { eventId: string }) {
  return (
    <section aria-label="Official bike partner" className="rounded-2xl bg-card p-3 ring-1 ring-border">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex">
        <div className="grid h-14 w-24 shrink-0 place-items-center rounded-xl bg-white px-2 ring-1 ring-black/10">
          <img src={SCOTT_LOGO_URL} alt={SCOTT_NAME} className="max-h-10 w-full object-contain" loading="lazy" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">Official bike partner</p>
          <p className="text-sm font-semibold text-ink">The bikes that set the route.</p>
          <p className="text-[11px] text-ink-soft">The Red Cherry Events team sets these routes on Scott bikes.</p>
        </div>
        <TrackedSponsorLink sponsorName={SCOTT_NAME} placement="event_strip" eventId={eventId} href={scottUrl("event_strip")}
          className="col-span-2 shrink-0 rounded-full bg-ink px-4 py-2 text-center text-xs font-bold text-white sm:col-span-1">
          See the bikes
        </TrackedSponsorLink>
      </div>
    </section>
  );
}

export function ScottRouteBadge({ eventId, className = "" }: { eventId?: string; className?: string }) {
  return (
    <TrackedSponsorLink sponsorName={SCOTT_NAME} placement="route_badge" eventId={eventId} href={scottUrl("route_badge")}
      ariaLabel="Route set on Scott, see the bikes"
      className={`inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink shadow-sm ring-1 ring-black/10 ${className}`}>
      Route set on <img src={SCOTT_LOGO_URL} alt="SCOTT" className="h-3.5 w-auto object-contain" loading="lazy" />
    </TrackedSponsorLink>
  );
}
