/**
 * Red Cherry Assistant embed script.
 *
 * Drop this just before </body> on any site:
 *
 *   <script>
 *     window.redCherryAssistantConfig = {
 *       origin: "https://riderhub.redcherryevents.co.za",
 *       position: "right",   // "left" or "right"
 *       color: "#E11D48",    // launcher background
 *       event: "<event uuid>", // optional: scope the chat to one event
 *       series: "weekend-warrior", // optional: scope the chat to an event series (ignored when event is set)
 *       focus: "<event uuid>",  // optional, with series: preselect one event of the series on its own page
 *       theme: "pep",        // optional: event colours inside the chat
 *       label: "Ask PE PLETT", // optional: text beside the icon on desktop
 *       bottom: 20,          // optional: px from the bottom
 *       zIndex: 1000000,     // optional
 *     };
 *   </script>
 *   <script src="https://riderhub.redcherryevents.co.za/embed-chat.js" async></script>
 */
(function () {
  "use strict";

  const cfg = window.redCherryAssistantConfig || {};
  const origin = cfg.origin || "https://riderhub.redcherryevents.co.za";
  const color = cfg.color || "#E11D48";
  const position = cfg.position === "left" ? "left" : "right";
  const label = typeof cfg.label === "string" ? cfg.label.trim() : "";
  const bottom = Number.isFinite(Number(cfg.bottom)) && cfg.bottom !== undefined ? Number(cfg.bottom) : 20;
  const zTop = Number.isFinite(Number(cfg.zIndex)) && cfg.zIndex !== undefined ? Number(cfg.zIndex) : 1000000;
  const OPEN_KEY = "rca-open";
  // Launcher names for known series; unknown slugs keep the generic label.
  const SERIES_NAMES = { "weekend-warrior": "Weekend Warrior" };
  const hasEvent = typeof cfg.event === "string" && !!cfg.event;
  const series = !hasEvent && typeof cfg.series === "string" ? cfg.series.trim() : "";
  const seriesName = series && Object.prototype.hasOwnProperty.call(SERIES_NAMES, series) ? SERIES_NAMES[series] : "";

  if (document.getElementById("red-cherry-assistant-root")) return;

  const isSmall = () => window.innerWidth < 640;

  function frameUrl() {
    const params = [];
    if (typeof cfg.event === "string" && cfg.event) params.push("event=" + encodeURIComponent(cfg.event));
    if (series) {
      params.push("series=" + encodeURIComponent(series));
      if (typeof cfg.focus === "string" && cfg.focus) params.push("focus=" + encodeURIComponent(cfg.focus));
    }
    if (typeof cfg.theme === "string" && cfg.theme) params.push("theme=" + encodeURIComponent(cfg.theme));
    return origin + "/embed/chat" + (params.length ? "?" + params.join("&") : "");
  }

  function rememberOpen(v) {
    try {
      if (v) sessionStorage.setItem(OPEN_KEY, "1");
      else sessionStorage.removeItem(OPEN_KEY);
    } catch (e) {
      /* storage blocked */
    }
  }
  function wasOpen() {
    try {
      return sessionStorage.getItem(OPEN_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  const root = document.createElement("div");
  root.id = "red-cherry-assistant-root";
  root.setAttribute("aria-live", "polite");

  const panel = document.createElement("div");
  panel.id = "red-cherry-assistant-panel";
  panel.style.cssText = [
    "display: none",
    "position: fixed",
    "z-index: " + zTop,
    "overflow: hidden",
    "border-radius: 16px",
    "box-shadow: 0 20px 50px rgba(0,0,0,0.25)",
    "background: #fff",
    "border: 1px solid rgba(0,0,0,0.08)",
  ].join(";");
  root.appendChild(panel);

  // Created on first open only, so pages that never open the chat don't load the app.
  let iframe = null;
  function ensureFrame() {
    if (iframe) return iframe;
    iframe = document.createElement("iframe");
    iframe.id = "red-cherry-assistant-frame";
    iframe.src = frameUrl();
    iframe.title = "Red Cherry Assistant";
    iframe.setAttribute("allow", "clipboard-write");
    iframe.style.cssText = "width: 100%; height: 100%; border: 0; display: block;";
    panel.appendChild(iframe);
    return iframe;
  }

  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  const launcher = document.createElement("button");
  launcher.id = "red-cherry-assistant-launcher";
  launcher.type = "button";
  const openLabel = label ? label : seriesName ? "Open " + seriesName + " assistant" : "Open Red Cherry assistant";
  launcher.style.cssText = [
    "position: fixed",
    "z-index: " + (zTop - 1),
    "bottom: " + bottom + "px",
    position + ": 20px",
    "height: 56px",
    "min-width: 56px",
    "border-radius: 28px",
    "border: 0",
    "cursor: pointer",
    "background-color: " + color,
    "color: #fff",
    "box-shadow: 0 6px 20px rgba(0,0,0,0.25)",
    "display: flex",
    "align-items: center",
    "justify-content: center",
    "gap: 8px",
    "font: 600 15px/1 system-ui, -apple-system, Segoe UI, sans-serif",
    "transition: transform 0.15s ease, box-shadow 0.15s ease",
  ].join(";");
  const labelSpan = document.createElement("span");
  labelSpan.textContent = label;

  function renderLauncher() {
    const showLabel = !!label && !isSmall();
    launcher.innerHTML = icon;
    if (showLabel) launcher.appendChild(labelSpan);
    launcher.style.padding = showLabel ? "0 20px 0 16px" : "0";
    launcher.style.width = showLabel ? "auto" : "56px";
  }

  launcher.addEventListener("mouseenter", () => {
    launcher.style.transform = "scale(1.05)";
    launcher.style.boxShadow = "0 8px 24px rgba(0,0,0,0.3)";
  });
  launcher.addEventListener("mouseleave", () => {
    launcher.style.transform = "scale(1)";
    launcher.style.boxShadow = "0 6px 20px rgba(0,0,0,0.25)";
  });

  function layout() {
    if (isSmall()) {
      panel.style.width = "100vw";
      panel.style.height = "100dvh";
      panel.style.maxHeight = "none";
      panel.style.top = "0";
      panel.style.left = "0";
      panel.style.bottom = "auto";
      panel.style.right = "auto";
      panel.style.borderRadius = "0";
    } else {
      panel.style.width = "380px";
      panel.style.height = "600px";
      panel.style.maxHeight = "calc(100dvh - " + (bottom + 80) + "px)";
      panel.style.top = "auto";
      panel.style.bottom = bottom + 68 + "px";
      panel.style.left = position === "left" ? "20px" : "auto";
      panel.style.right = position === "right" ? "20px" : "auto";
      panel.style.borderRadius = "16px";
    }
  }

  let open = false;

  function updateLauncher() {
    // On phones the panel is full screen, so the launcher must not sit over the input.
    launcher.style.display = open && isSmall() ? "none" : "flex";
    launcher.setAttribute("aria-expanded", open ? "true" : "false");
    launcher.setAttribute("aria-label", open ? "Close Red Cherry assistant" : openLabel);
  }

  function setOpen(v, focus) {
    open = v;
    rememberOpen(v);
    if (open) {
      const frame = ensureFrame();
      layout();
      panel.style.display = "block";
      if (focus) setTimeout(() => frame.focus(), 0);
    } else {
      panel.style.display = "none";
    }
    updateLauncher();
  }

  launcher.addEventListener("click", () => setOpen(!open, true));

  window.addEventListener("resize", () => {
    layout();
    renderLauncher();
    updateLauncher();
  });

  window.addEventListener("message", (event) => {
    // Trust the chat frame itself; the site may load it from either Rider Hub domain.
    if (!iframe || event.source !== iframe.contentWindow) return;
    const data = event.data;
    if (data && typeof data === "object" && data.type === "red-cherry-assistant-close") setOpen(false, false);
  });

  document.body.appendChild(root);
  document.body.appendChild(launcher);
  renderLauncher();
  layout();
  updateLauncher();
  // Reopen after moving between pages if the chat was open before.
  if (wasOpen()) setOpen(true, false);
})();
