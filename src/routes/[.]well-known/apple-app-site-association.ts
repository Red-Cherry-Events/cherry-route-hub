import { createFileRoute } from "@tanstack/react-router";

// Links the iOS app to this site for password autofill and opening links in the app.
// applinks lets iPhones with the app open Rider Hub links straight in the app.
const APP_ID = "S2HW74W6NW.za.co.redcherryevents.riderhub";
const AASA = {
  webcredentials: { apps: [APP_ID] },
  applinks: {
    details: [
      {
        appIDs: [APP_ID],
        components: [
          // Tracked email links: the app opens them itself and goes to the page
          // they point at (see resolveOpenedLink in src/lib/app-links.ts).
          { "/": "/api/public/e/c/*" },
          ...["/api/*", "/.lovable/*", "/embed*", "/ice-overlay/*", "/ice-control/*", "/ice-switch/*", "/reset-password*", "/auth/callback*", "/~oauth*"].map((p) => ({ "/": p, exclude: true })),
          { "/": "*" },
        ],
      },
    ],
  },
};

export const Route = createFileRoute("/.well-known/apple-app-site-association")({
  server: {
    handlers: {
      GET: () =>
        new Response(JSON.stringify(AASA), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
