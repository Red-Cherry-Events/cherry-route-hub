import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function IceStreamVideo({ id, autoplay }: { id: string; autoplay: boolean }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [landscape, setLandscape] = useState(true);
  const fullscreen = expanded || nativeFullscreen;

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
            <iframe src={`https://www.youtube.com/embed/${id}?autoplay=${autoplay ? 1 : 0}&rel=0&fs=1&playsinline=1`} title="Inner City Enduro live stream" className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        </div>
  );
}