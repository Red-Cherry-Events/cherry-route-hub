// One place that knows which web addresses belong to the Rider Hub itself.
// Used to keep in-app links inside the app (news posts, links opened from
// WhatsApp or email) instead of bouncing riders out to a browser tab.

/** Hosts that serve the Rider Hub. Both names point at the same app. */
export const APP_HOSTS: readonly string[] = [
  "riderhub.redcherryevents.co.za",
  "riderapp.redcherryevents.co.za",
];

/** Server-only paths: never treated as in-app pages. */
const NON_PAGE_PREFIXES = ["/api/", "/.well-known/", "/.lovable/", "/~oauth", "/lovable/"];

/**
 * The in-app path ("/spectate/abc?tab=results") for a Rider Hub web address,
 * or null when the address points somewhere else.
 */
export function appPathFromUrl(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!APP_HOSTS.includes(u.hostname.toLowerCase())) return null;
  if (NON_PAGE_PREFIXES.some((p) => u.pathname.startsWith(p))) return null;
  return (u.pathname || "/") + u.search + u.hash;
}

/**
 * Where an opened link should land inside the app.
 *
 * Email links are wrapped in a click-tracking address
 * (/api/public/e/c/<id>?u=<real link>). When the real link is a Rider Hub page
 * the app goes straight to it and reports the click in the background; any
 * other tracked link is left to the server redirect.
 */
export function resolveOpenedLink(url: string): { path: string; trackUrl?: string } | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!APP_HOSTS.includes(u.hostname.toLowerCase())) return null;
  if (u.pathname.startsWith("/api/public/e/c/")) {
    const target = u.searchParams.get("u") ?? "";
    const inner = appPathFromUrl(target);
    const tracked = u.pathname + u.search;
    return inner ? { path: inner, trackUrl: tracked } : { path: tracked };
  }
  const path = appPathFromUrl(url);
  return path ? { path } : null;
}
