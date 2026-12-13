import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { Crosshair, MessageCircle, Phone, Send, X } from "lucide-react";
import "leaflet/dist/leaflet.css";
import type { CustomMarker, EventRoute } from "@/lib/mock-data";
import { boundsFromCoords, parseKml, type LatLngAlt } from "@/lib/geo";
import { routeDistanceMarkers } from "@/lib/route-distance-markers";
import { offRouteMessage, privateRouteProgress } from "@/lib/private-route-guidance";
import { isNativeApp, openAppSettings } from "@/lib/native";
import { Button } from "@/components/ui/button";

type Fix = { lat: number; lng: number; accuracy: number; heading: number | null };

type WakeLockSentinelLike = { release: () => Promise<void>; released: boolean };

function FollowCamera({
  bounds,
  fix,
  following,
  onPause,
}: {
  bounds: [[number, number], [number, number]] | null;
  fix: Fix | null;
  following: boolean;
  onPause: () => void;
}) {
  const map = useMap();
  const opened = useRef(false);

  useEffect(() => {
    const pause = () => onPause();
    map.on("dragstart", pause);
    return () => {
      map.off("dragstart", pause);
    };
  }, [map, onPause]);

  useEffect(() => {
    map.invalidateSize();
    if (fix && following) {
      map.setView([fix.lat, fix.lng], opened.current ? map.getZoom() : Math.max(16, map.getZoom()), { animate: false });
      opened.current = true;
    } else if (!opened.current && bounds) {
      map.fitBounds(bounds, { padding: [28, 28] });
    }
  }, [map, bounds, fix, following]);

  return null;
}

function markerIcon(label: string, color: string) {
  return L.divIcon({
    className: "private-route-marker",
    html: `<div style="display:grid;place-items:center;min-width:32px;height:32px;padding:0 7px;border-radius:9999px;background:${color};color:white;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:10px;font-weight:800;white-space:nowrap">${label}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function markerShortLabel(marker: CustomMarker, index: number) {
  if (index === 0) return "S/F";
  if (/turnaround/i.test(marker.name)) return "TOP";
  return String(index + 1);
}

export default function PrivateRouteFollow({ route, onClose }: { route: EventRoute; onClose: () => void }) {
  const [lines, setLines] = useState<LatLngAlt[][]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fix, setFix] = useState<Fix | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [following, setFollowing] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [sender, setSender] = useState<"Michelle" | "Zoe">("Michelle");
  const markers = useMemo(() => (route.customMarkers ?? []).filter((m) => m.icon !== "aid" && m.icon !== "warning"), [route]);
  const color = route.color ?? "#c23b5e";

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const loaded: LatLngAlt[][] = [];
        for (const url of route.kmlUrls ?? []) {
          const response = await fetch(url);
          if (!response.ok) throw new Error("The route file could not be loaded.");
          const parsed = parseKml(await response.text());
          loaded.push(...parsed.lines);
        }
        if (!loaded.length) throw new Error("The route file has no route line.");
        if (!cancelled) setLines(loaded);
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "The route could not be loaded.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [route]);

  // This component mounts only after the explicit Follow route tap. No position
  // is written to storage, uploaded to Rider Hub or shared with race control.
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("This browser does not offer location. Open the latest Rider Hub app or a current browser.");
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setFix({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          heading: position.coords.heading,
        });
        setLocationError(null);
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission is off. Allow it for Rider Hub, then come back and tap Follow route again."
            : "Your phone cannot find a GPS position yet. Move into an open area and keep this screen open.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
    };
    const request = async () => {
      if (!nav.wakeLock || document.visibilityState !== "visible") return;
      try {
        const next = await nav.wakeLock.request("screen");
        if (cancelled) await next.release();
        else sentinel = next;
      } catch {
        // Some phones and native shells manage screen wake themselves.
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      if (sentinel && !sentinel.released) void sentinel.release();
    };
  }, []);

  const bounds = useMemo(() => boundsFromCoords(lines.flat()), [lines]);
  const kmMarkers = useMemo(() => routeDistanceMarkers(lines), [lines]);
  const progress = useMemo(
    () => (fix ? privateRouteProgress(lines, fix.lat, fix.lng) : null),
    [lines, fix],
  );
  const offRoute = fix && progress ? offRouteMessage(progress, fix) : null;
  const mapLink = fix ? `https://www.google.com/maps?q=${fix.lat.toFixed(6)},${fix.lng.toFixed(6)}` : "";
  const shareText = fix
    ? `${sender} is here on the Nerinakloof Vert 15K: ${mapLink}`
    : "";

  return (
    <div className="fixed inset-0 z-[1200] flex h-[100dvh] flex-col bg-background" role="dialog" aria-modal="true" aria-label="Follow Nerinakloof route">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} aria-label="Close route follow" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary text-ink">
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-ink-soft">On-device follow mode</p>
          <h2 className="truncate font-display text-sm font-bold text-ink">Nerinakloof Vert 15K</h2>
        </div>
        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-ink-soft">Not live tracking</span>
      </header>

      <div className="relative min-h-0 flex-1">
        <MapContainer center={[-33.96547, 18.92496]} zoom={14} style={{ height: "100%", width: "100%" }} zoomControl={false} maxZoom={20}>
          <TileLayer attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>' url="https://a.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={20} maxNativeZoom={19} />
          <FollowCamera bounds={bounds} fix={fix} following={following} onPause={() => setFollowing(false)} />
          {lines.map((line, index) => (
            <Polyline key={`route-base-${index}`} positions={line.map(([lng, lat]) => [lat, lng] as [number, number])} pathOptions={{ color: "#ffffff", weight: 9, opacity: 0.85 }} />
          ))}
          {lines.map((line, index) => (
            <Polyline key={`route-${index}`} positions={line.map(([lng, lat]) => [lat, lng] as [number, number])} pathOptions={{ color, weight: 5, opacity: 0.95 }} />
          ))}
          {kmMarkers.map((marker) => (
            <Marker key={`km-${marker.km}`} position={[marker.coord[1], marker.coord[0]]} interactive={false} icon={markerIcon(String(marker.km), "#25313b")} />
          ))}
          {markers.map((marker, index) => (
            <Marker key={marker.id} position={[marker.lat, marker.lng]} icon={markerIcon(markerShortLabel(marker, index), marker.color ?? color)}>
              <Tooltip permanent direction="bottom" offset={[0, 16]}>{marker.name}</Tooltip>
            </Marker>
          ))}
          {fix ? (
            <>
              <Circle center={[fix.lat, fix.lng]} radius={Math.max(5, fix.accuracy)} pathOptions={{ color: "#2563eb", weight: 1, fillColor: "#3b82f6", fillOpacity: 0.14 }} />
              <Marker position={[fix.lat, fix.lng]} interactive={false} zIndexOffset={1000} icon={L.divIcon({ className: "private-route-position", html: '<div style="width:22px;height:22px;border-radius:9999px;background:#2563eb;border:4px solid white;box-shadow:0 0 0 4px rgba(37,99,235,.25),0 2px 8px rgba(0,0,0,.35)"></div>', iconSize: [22, 22], iconAnchor: [11, 11] })} />
            </>
          ) : null}
        </MapContainer>
        <Button
          type="button"
          size="icon"
          variant={following ? "secondary" : "default"}
          className="absolute right-3 top-3 z-[500] h-11 w-11 shadow-lg"
          aria-label="Re-centre on my position"
          disabled={!fix}
          onClick={() => {
            setFollowing(true);
            if (fix) setFix({ ...fix });
          }}
        >
          <Crosshair className="h-5 w-5" />
        </Button>
        {loadError ? <div className="absolute inset-x-3 top-3 z-[500] rounded-xl bg-card p-3 text-center text-xs font-semibold text-destructive shadow-lg">{loadError}</div> : null}
      </div>

      <section className="max-h-[47dvh] shrink-0 overflow-y-auto border-t border-border bg-card px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">
              {progress ? `${(progress.alongM / 1000).toFixed(1)} km along · ${(progress.remainingM / 1000).toFixed(1)} km remaining` : "Finding your position…"}
            </p>
            <p className={`mt-0.5 text-xs ${offRoute ? "font-bold text-destructive" : "text-ink-soft"}`}>
              {offRoute ?? (fix ? `GPS accuracy about ${Math.round(fix.accuracy)} m` : "Your blue dot appears when GPS is ready.")}
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" disabled={!fix} onClick={() => setShareOpen((open) => !open)}>
            <Send className="h-4 w-4" /> Send my location
          </Button>
        </div>

        {locationError ? (
          <div className="mt-3 rounded-xl bg-secondary/70 p-3 text-xs text-ink">
            <p className="font-semibold">{locationError}</p>
            <p className="mt-1 text-ink-soft">
              {isNativeApp()
                ? "In your phone Settings, open Rider Hub, then Location, and choose While Using the App."
                : "On iPhone, open Settings, Privacy & Security, Location Services, then allow your browser. On Android, use the padlock beside the web address and allow Location."}
            </p>
            {isNativeApp() ? <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void openAppSettings()}>Open app settings</Button> : null}
          </div>
        ) : null}

        {shareOpen && fix ? (
          <div className="mt-3 rounded-xl border border-border bg-background p-3">
            <p className="text-xs font-semibold text-ink">Who is sending this position?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["Michelle", "Zoe"] as const).map((name) => (
                <button key={name} type="button" onClick={() => setSender(name)} aria-pressed={sender === name} className={`rounded-xl px-3 py-2 text-sm font-bold ${sender === name ? "bg-primary text-primary-foreground" : "bg-secondary text-ink"}`}>{name}</button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-bold text-primary-foreground"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
              <a href={`sms:?&body=${encodeURIComponent(shareText)}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-2.5 text-sm font-bold text-ink"><Send className="h-4 w-4" /> SMS</a>
            </div>
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-3 gap-2">
          <a href="tel:0219370300" className="rounded-xl bg-secondary px-2 py-2 text-center text-[11px] font-bold text-ink"><Phone className="mx-auto mb-1 h-4 w-4" />Wilderness Search & Rescue<br />021 937 0300</a>
          <a href="tel:0824670405" className="rounded-xl bg-secondary px-2 py-2 text-center text-[11px] font-bold text-ink"><Phone className="mx-auto mb-1 h-4 w-4" />Jonkershoek emergency<br />082 467 0405</a>
          <a href="tel:112" className="rounded-xl bg-secondary px-2 py-2 text-center text-[11px] font-bold text-ink"><Phone className="mx-auto mb-1 h-4 w-4" />Emergency<br />112</a>
        </div>
        <p className="mt-2 text-center text-[10px] leading-relaxed text-ink-soft">Follow mode keeps GPS on this phone. It does not start live tracking, notify race control or send an SOS. Sharing happens only when you choose WhatsApp or SMS.</p>
      </section>
    </div>
  );
}
