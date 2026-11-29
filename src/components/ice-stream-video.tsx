import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackAction } from "@/lib/event-analytics";

type YouTubePlayer = {
  destroy: () => void;
  getPlayerState: () => number;
};
type YouTubePlayerEvent = { target: YouTubePlayer; data: number };
type YouTubeNamespace = {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    playerVars: { autoplay: number; rel: number; fs: number; playsinline: number };
    events: {
      onReady: (event: { target: YouTubePlayer }) => void;
      onStateChange: (event: YouTubePlayerEvent) => void;
    };
  }) => YouTubePlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number; BUFFERING: number };
};
type YouTubeWindow = Window & {
  YT?: YouTubeNamespace;
  onYouTubeIframeAPIReady?: () => void;
};

let youtubeApiPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeApi(): Promise<YouTubeNamespace> {
  const youtubeWindow = window as YouTubeWindow;
  if (youtubeWindow.YT?.Player) return Promise.resolve(youtubeWindow.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("YouTube player timed out")), 12000);
    const previousReady = youtubeWindow.onYouTubeIframeAPIReady;
    youtubeWindow.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      window.clearTimeout(timeout);
      if (youtubeWindow.YT?.Player) resolve(youtubeWindow.YT);
      else reject(new Error("YouTube player unavailable"));
    };
    const existing = document.getElementById("youtube-iframe-api");
    if (existing) {
      existing.addEventListener("error", () => {
        window.clearTimeout(timeout);
        reject(new Error("YouTube player failed to load"));
      }, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = "youtube-iframe-api";
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error("YouTube player failed to load"));
    };
    document.head.appendChild(script);
  });
  return youtubeApiPromise;
}

export function IceStreamVideo({ id, autoplay, eventId }: { id: string; autoplay: boolean; eventId: string }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const youtubeTargetRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [landscape, setLandscape] = useState(true);
  const [apiFailed, setApiFailed] = useState(false);
  const fullscreen = expanded || nativeFullscreen;

  useEffect(() => {
    const player = playerRef.current;
    if (!player || typeof IntersectionObserver === "undefined") return;
    let pending = 0;
    let viewed = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target !== player) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5 && !viewed && !pending) {
          pending = window.setTimeout(() => {
            viewed = true;
            const properties = { event_id: eventId, video_id: id, placement: "ice_event_info" };
            trackAction("live_stream_viewed", properties);
            window.__lovableEvents?.track?.("project.live_stream_viewed", properties);
          }, 1000);
        } else if (!entry.isIntersecting && pending) {
          window.clearTimeout(pending);
          pending = 0;
        }
      }
    }, { threshold: [0, 0.5] });
    observer.observe(player);
    return () => {
      observer.disconnect();
      if (pending) window.clearTimeout(pending);
    };
  }, [eventId, id]);

  useEffect(() => {
    const target = youtubeTargetRef.current;
    if (!target) return;
    let cancelled = false;
    let player: YouTubePlayer | null = null;
    let playingSince = 0;
    let started = false;
    let lastState = -1;

    const flushWatch = (reason: "heartbeat" | "pause" | "ended" | "buffering" | "hidden" | "exit") => {
      if (!playingSince) return;
      const engagedSeconds = Math.floor((Date.now() - playingSince) / 1000);
      playingSince = 0;
      if (engagedSeconds < 1) return;
      const properties = { event_id: eventId, video_id: id, placement: "ice_event_info", engaged_seconds: engagedSeconds, reason };
      trackAction("live_stream_engagement", properties);
      window.__lovableEvents?.track?.("project.live_stream_engagement", properties);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushWatch("hidden");
      else if (lastState === 1 && !playingSince) playingSince = Date.now();
    };
    const onPageHide = () => flushWatch("exit");
    const heartbeat = window.setInterval(() => flushWatch("heartbeat"), 60_000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    void loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(target, {
        videoId: id,
        playerVars: { autoplay: autoplay ? 1 : 0, rel: 0, fs: 1, playsinline: 1 },
        events: {
          onReady: (event) => {
            const iframe = (event.target as unknown as { getIframe?: () => HTMLIFrameElement }).getIframe?.();
            iframe?.setAttribute("title", "Inner City Enduro live stream");
            iframe?.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen");
            iframe?.setAttribute("allowfullscreen", "");
            iframe?.classList.add("h-full", "w-full");
          },
          onStateChange: (event) => {
            lastState = event.data;
            if (event.data === YT.PlayerState.PLAYING) {
              if (!started) {
                started = true;
                const properties = { event_id: eventId, video_id: id, placement: "ice_event_info" };
                trackAction("live_stream_started", properties);
                window.__lovableEvents?.track?.("project.live_stream_started", properties);
              }
              if (document.visibilityState !== "hidden" && !playingSince) playingSince = Date.now();
            } else if (event.data === YT.PlayerState.PAUSED) {
              flushWatch("pause");
            } else if (event.data === YT.PlayerState.ENDED) {
              flushWatch("ended");
            } else if (event.data === YT.PlayerState.BUFFERING) {
              flushWatch("buffering");
            }
          },
        },
      });
    }).catch(() => {
      if (!cancelled) setApiFailed(true);
    });

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      flushWatch("exit");
      player?.destroy();
    };
  }, [autoplay, eventId, id]);

  useEffect(() => {
    const sync = () => setNativeFullscreen(document.fullscreenElement === playerRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    const player = playerRef.current;
    if (!expanded || !player) return;
    // The top layer escapes map/app stacking contexts without moving the DOM.
    // Even reparenting the same iframe can reload its browsing context.
    if (player.showPopover) {
      player.setAttribute("popover", "manual");
      player.showPopover();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
      if (event.key === "Tab") {
        const controls = Array.from(player.querySelectorAll<HTMLButtonElement>("button"));
        const current = controls.findIndex((control) => control === document.activeElement);
        const next = controls[(current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length];
        event.preventDefault();
        next?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      if (player.hasAttribute("popover")) {
        player.hidePopover();
        player.removeAttribute("popover");
      }
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      buttonRef.current?.focus();
    };
  }, [expanded]);

  async function toggleFullscreen() {
    if (expanded) { setExpanded(false); return; }
    if (document.fullscreenElement === playerRef.current && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    setLandscape(true);
    if (playerRef.current?.requestFullscreen) {
      try { await playerRef.current.requestFullscreen(); return; } catch { /* Full-window fallback for phones. */ }
    }
    setExpanded(true);
  }

  return (
        <div ref={playerRef} role={expanded ? "dialog" : undefined} aria-modal={expanded ? true : undefined} aria-label={expanded ? "Inner City Enduro live stream" : undefined} className={`ice-stream-player bg-ink text-primary-foreground ${fullscreen ? "ice-stream-player--fullscreen" : "overflow-hidden rounded-2xl ring-1 ring-border"} ${fullscreen && landscape ? "ice-stream-player--landscape" : ""}`}>
          <div className="ice-stream-surface">
            <div className="ice-stream-controls">
              {fullscreen ? <Button type="button" variant="secondary" size="icon" onClick={() => setLandscape((value) => !value)} aria-label="Rotate video" title="Rotate video" aria-pressed={landscape}><RotateCw /></Button> : null}
              <Button ref={buttonRef} type="button" variant="secondary" size="icon" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Exit video fullscreen" : "Make video fullscreen"} title={fullscreen ? "Exit fullscreen" : "Fullscreen"}>
                {fullscreen ? <Minimize2 /> : <Maximize2 />}
              </Button>
            </div>
            {apiFailed ? (
              <iframe src={`https://www.youtube.com/embed/${id}?autoplay=${autoplay ? 1 : 0}&rel=0&fs=1&playsinline=1`} title="Inner City Enduro live stream" className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            ) : (
              <div ref={youtubeTargetRef} className="h-full w-full" />
            )}
          </div>
        </div>
  );
}
