import { useQuery } from "@tanstack/react-query";
import { Download, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { csvCell } from "@/lib/security-rules";

const ICE_EVENT_ID = "f046ce38-e687-4038-959d-271ba20825f0";

type Summary = {
  stream: {
    views: number;
    viewers: number;
    starts: number;
    starters: number;
    watch_seconds: number;
  };
  sponsors: {
    sponsor_name: string;
    impressions: number;
    unique_viewers: number;
    clicks: number;
    click_through_pct: number;
  }[];
};

function watchTime(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function IceLiveAnalytics({ since, rangeKey }: { since: string; rangeKey: string }) {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["ice-live-sponsor-summary", rangeKey],
    queryFn: async (): Promise<Summary> => {
      const rpc = supabase.rpc.bind(supabase) as unknown as (
        name: string,
        args: { _since: string },
      ) => Promise<{ data: unknown; error: { message: string } | null }>;
      const { data, error } = await rpc("ice_live_sponsor_summary", { _since: since });
      if (error) throw error;
      return data as Summary;
    },
    staleTime: 30_000,
  });

  const stream = {
    views: Number(data?.stream.views ?? 0),
    viewers: Number(data?.stream.viewers ?? 0),
    starts: Number(data?.stream.starts ?? 0),
    starters: Number(data?.stream.starters ?? 0),
    watchSeconds: Number(data?.stream.watch_seconds ?? 0),
  };
  const sponsors = (data?.sponsors ?? []).map((sponsor) => ({
    ...sponsor,
    impressions: Number(sponsor.impressions),
    unique_viewers: Number(sponsor.unique_viewers),
    clicks: Number(sponsor.clicks),
    click_through_pct: Number(sponsor.click_through_pct),
  }));

  function downloadCsv() {
    const rows = [
      ["Sponsor", "Logo views", "Unique viewers", "Website clicks", "Click-through rate"],
      ...sponsors.map((sponsor) => [sponsor.sponsor_name, sponsor.impressions, sponsor.unique_viewers, sponsor.clicks, `${sponsor.click_through_pct}%`]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\n")}`;
    const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = `ice-stream-sponsor-engagement-${rangeKey}-days.csv`;
    link.click();
    URL.revokeObjectURL(href);
  }

  return (
    <section className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink-soft">ICE live stream and sponsors</h2>
          <p className="mt-1 max-w-2xl text-xs text-ink-soft">Stream views, verified YouTube starts and engaged watch time, plus every sponsor logo view and website click. Clicks show interest, not confirmed sales.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void refetch()} className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-background text-ink-soft" aria-label="Refresh ICE live analytics">
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={downloadCsv} disabled={sponsors.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-ink disabled:opacity-40">
            <Download className="h-4 w-4" /> Download CSV
          </button>
        </div>
      </div>
      {isLoading ? <p className="text-sm text-ink-soft">Loading live engagement...</p> : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <MiniStat label="Player views" value={stream.views} sub={`${stream.viewers} visitors`} />
            <MiniStat label="Stream starts" value={stream.starts} sub={`${stream.starters} viewers`} />
            <MiniStat label="Engaged watch time" value={watchTime(stream.watchSeconds)} sub="Actual playing time" />
            <MiniStat label="Sponsor clicks" value={sponsors.reduce((total, sponsor) => total + sponsor.clicks, 0)} sub="Across both logo rows" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide text-ink-soft"><th className="pb-2">Sponsor</th><th className="pb-2 text-right">Logo views</th><th className="pb-2 text-right">Visitors</th><th className="pb-2 text-right">Website clicks</th><th className="pb-2 text-right">CTR</th></tr></thead>
              <tbody>
                {sponsors.map((sponsor) => (
                  <tr key={sponsor.sponsor_name} className="border-t border-border"><td className="py-2 pr-3 font-semibold text-ink">{sponsor.sponsor_name}</td><td className="py-2 text-right tabular-nums">{sponsor.impressions}</td><td className="py-2 text-right tabular-nums">{sponsor.unique_viewers}</td><td className="py-2 text-right tabular-nums">{sponsor.clicks}</td><td className="py-2 text-right font-semibold tabular-nums">{sponsor.click_through_pct}%</td></tr>
                ))}
                {sponsors.length === 0 ? <tr><td colSpan={5} className="py-5 text-center text-ink-soft">No ICE live stream sponsor activity in this period.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <div className="rounded-lg bg-secondary/60 p-3">
      <p className="text-[11px] font-semibold uppercase text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tabular-nums text-ink">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-soft">{sub}</p>
    </div>
  );
}
