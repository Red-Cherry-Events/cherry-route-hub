import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { csvCell } from "@/lib/security-rules";
import { curatedSponsorsFor } from "@/lib/event-sponsor-overrides";

type Row = { sponsor_name: string; placement: string; impressions: number; unique_viewers: number; clicks: number; click_through_pct: number };

const PLACEMENT_LABEL: Record<string, string> = {
  sponsors: "Sponsor wall", event_strip: "Bike partner strip", route_badge: "Route badge", ice_live_stream: "ICE stream",
};

/** Sponsor logo views and clicks for any event with a curated sponsor set. Clicks show interest, not sales. */
export function EventSponsorAnalytics({ since, rangeKey }: { since: string; rangeKey: string }) {
  const eventsQ = useQuery({
    queryKey: ["sponsor-report-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("id, name, event_date").order("event_date", { ascending: false }).limit(500);
      if (error) throw error;
      return (data ?? []).filter((e) => curatedSponsorsFor(e.name));
    },
    staleTime: 5 * 60_000,
  });
  const [picked, setPicked] = useState("");
  const eventId = picked || eventsQ.data?.[0]?.id || "";
  const q = useQuery({
    queryKey: ["event-sponsor-summary", eventId, rangeKey],
    enabled: !!eventId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("event_sponsor_logo_summary", { _since: since, _event_id: eventId });
      if (error) throw error;
      return ((data ?? []) as unknown as Row[]).map((r) => ({ ...r, impressions: Number(r.impressions), unique_viewers: Number(r.unique_viewers), clicks: Number(r.clicks), click_through_pct: Number(r.click_through_pct) }));
    },
    staleTime: 30_000,
  });
  const rows = q.data ?? [];
  const eventName = eventsQ.data?.find((e) => e.id === eventId)?.name ?? "event";

  function downloadCsv() {
    const out = [["Sponsor", "Placement", "Logo views", "Unique viewers", "Website clicks", "Click-through rate"],
      ...rows.map((r) => [r.sponsor_name, PLACEMENT_LABEL[r.placement] ?? r.placement, r.impressions, r.unique_viewers, r.clicks, `${r.click_through_pct}%`])];
    const href = URL.createObjectURL(new Blob([`\uFEFF${out.map((l) => l.map(csvCell).join(",")).join("\n")}`], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = `${eventName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-sponsor-logos-${rangeKey}-days.csv`;
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink-soft">Event sponsor logos</h2>
          <p className="mt-1 max-w-2xl text-xs text-ink-soft">Logo views and website clicks per sponsor and placement. Clicks show interest, not confirmed sales.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={eventId} onChange={(e) => setPicked(e.target.value)} className="max-w-[240px] rounded-lg border border-border bg-background px-2 py-2 text-xs text-ink" aria-label="Event">
            {(eventsQ.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <button type="button" onClick={downloadCsv} disabled={rows.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-ink disabled:opacity-40">
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-ink-soft"><th className="pb-2">Sponsor</th><th className="pb-2">Placement</th><th className="pb-2 text-right">Logo views</th><th className="pb-2 text-right">Visitors</th><th className="pb-2 text-right">Clicks</th><th className="pb-2 text-right">CTR</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.sponsor_name}-${r.placement}`} className="border-t border-border"><td className="py-2 pr-3 font-semibold text-ink">{r.sponsor_name}</td><td className="py-2 text-ink-soft">{PLACEMENT_LABEL[r.placement] ?? r.placement}</td><td className="py-2 text-right tabular-nums">{r.impressions}</td><td className="py-2 text-right tabular-nums">{r.unique_viewers}</td><td className="py-2 text-right tabular-nums">{r.clicks}</td><td className="py-2 text-right font-semibold tabular-nums">{r.click_through_pct}%</td></tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={6} className="py-5 text-center text-ink-soft">{q.isLoading ? "Loading..." : "No sponsor logo activity for this event in this period."}</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
