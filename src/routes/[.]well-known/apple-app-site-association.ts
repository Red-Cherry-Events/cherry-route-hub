import { createFileRoute } from "@tanstack/react-router";

// Links the iOS app to this site so iPhone password autofill works in the app.
const AASA = { webcredentials: { apps: ["S2HW74W6NW.za.co.redcherryevents.riderhub"] } };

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
