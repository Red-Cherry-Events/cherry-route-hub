import { createFileRoute } from "@tanstack/react-router";

// Links the Android app to this site so Rider Hub links open straight in the
// app (Android App Links). Android only trusts the link when the app on the
// phone was signed with one of these certificates, so the list must hold the
// SHA-256 fingerprint of the Play "App signing key certificate" (Play Console
// -> Test and release -> App integrity -> App signing), plus the upload key
// if builds are ever installed outside Play.
//
// Until a fingerprint is added the file is an empty list: links simply keep
// opening in the browser, exactly as before.
const PACKAGE = "za.co.redcherryevents.riderhub";
const SHA256_CERT_FINGERPRINTS: string[] = [
  // "AA:BB:CC:…"  <- Play app signing key
];

const STATEMENTS = SHA256_CERT_FINGERPRINTS.length
  ? [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: PACKAGE,
          sha256_cert_fingerprints: SHA256_CERT_FINGERPRINTS,
        },
      },
    ]
  : [];

export const Route = createFileRoute("/.well-known/assetlinks.json")({
  server: {
    handlers: {
      GET: () =>
        new Response(JSON.stringify(STATEMENTS), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
