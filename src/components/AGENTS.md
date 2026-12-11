# src/components

- Inner City Enduro gets its own home-screen feature above a rider's own entered events while it is inside its race week (`ice-home-feature.tsx`, tested); the guest spotlight, the signed-in spotlight and the sport lists all skip that event so it never repeats.
- iPhone install prompts link to the App Store via APP_STORE_URL (src/lib/app-store.ts); Android keeps the browser install flow.
