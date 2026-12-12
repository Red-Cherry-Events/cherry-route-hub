import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { completeEmbedHandoff } from "@/lib/embed-handoff.functions";
import { CONNECT_TRUSTED_KEY, connectNeedsConfirm, handoffCheck, isHandoffCode } from "@/lib/embed-handoff";
import { embedThemeVars } from "@/lib/embed-theme";

// Opened from the website chat (popup or new tab). The rider signs in here,
// first-party, and this window marks the chat's one-time challenge as theirs.
// It completes on its own only in the tab the chat itself opened; any other
// tab (an email link, a link someone sent) must confirm first.
export const Route = createFileRoute("/embed/connect")({
  validateSearch: (search: Record<string, unknown>): { h?: string; theme?: string } => ({
    ...(typeof search["h"] === "string" ? { h: search["h"] } : {}),
    ...(search["theme"] === "pep" || search["theme"] === "gravduro" ? { theme: search["theme"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Connecting your Rider Hub account" },
      { name: "description", content: "Sign the Red Cherry website chat in with your Rider Hub account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Connecting your Rider Hub account" },
      { property: "og:description", content: "Sign the Red Cherry website chat in with your Rider Hub account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Connect,
});

function openerIsThisSite(): boolean {
  try {
    return !!window.opener && window.opener.location.origin === window.location.origin;
  } catch {
    return false;
  }
}

function readTrusted(): string | null {
  try {
    return sessionStorage.getItem(CONNECT_TRUSTED_KEY);
  } catch {
    return null;
  }
}

type State = "working" | "confirm" | "done" | "cancelled" | "error";

function Connect() {
  const { h, theme } = Route.useSearch();
  const complete = useServerFn(completeEmbedHandoff);
  const [state, setState] = useState<State>("working");
  const [email, setEmail] = useState("");
  const [check, setCheck] = useState("");
  const chatName = theme === "pep" ? "the PE PLETT chat" : theme === "gravduro" ? "the GravDuro chat" : "the chat";
  const websiteChat = theme === "pep" ? "the PE PLETT website chat" : theme === "gravduro" ? "the GravDuro website chat" : "the website chat";

  async function finish() {
    setState("working");
    if (isHandoffCode(h)) {
      try {
        await complete({ data: { code: h } });
      } catch (e) {
        console.error("embed hand-off failed", e);
        setState("error");
        return;
      }
    }
    setState("done");
    setTimeout(() => window.close(), 600);
  }

  useEffect(() => {
    void (async () => {
      // First load only: trust this tab for this code when the chat on this site opened it.
      if (isHandoffCode(h) && readTrusted() !== h && openerIsThisSite()) {
        try {
          sessionStorage.setItem(CONNECT_TRUSTED_KEY, h);
        } catch {
          /* storage blocked: falls back to the confirm screen */
        }
      }
      const { data } = await supabase.auth.getSession();
      const s = data.session;
      const qs = new URLSearchParams();
      if (h) qs.set("h", h);
      if (theme) qs.set("theme", theme);
      const self = `/embed/connect${qs.toString() ? `?${qs.toString()}` : ""}`;
      if (!s) {
        const authQs = new URLSearchParams({ embed: "1", next: self });
        if (theme) authQs.set("theme", theme);
        window.location.replace(`/auth?${authQs.toString()}`);
        return;
      }
      setEmail(s.user.email ?? "your account");
      if (!isHandoffCode(h)) {
        setState("error");
        return;
      }
      if (connectNeedsConfirm(readTrusted(), h)) {
        setCheck(await handoffCheck(h));
        setState("confirm");
        return;
      }
      if (openerIsThisSite()) {
        try {
          window.opener.postMessage(
            { type: "rce-embed-session", access_token: s.access_token, refresh_token: s.refresh_token },
            window.location.origin,
          );
        } catch {
          /* the code hand-off covers it */
        }
      }
      await finish();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h, theme]);

  const btn = "mt-4 w-full rounded-xl cherry-gradient py-2.5 text-sm font-bold text-white";
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-secondary/40 p-6 text-center" style={embedThemeVars(theme)}>
      <div className="w-full max-w-sm rounded-3xl bg-card p-6 shadow-lg ring-1 ring-border">
        {state === "working" ? (
          <p className="text-sm text-ink-soft">Connecting your account…</p>
        ) : state === "confirm" ? (
          <>
            <p className="font-display text-lg font-bold text-ink">
              Connect {websiteChat} to {email}?
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              Only do this if you just tapped Sign in in the chat on this device. Your chat shows the code{" "}
              <span className="font-mono font-bold text-ink">{check}</span>.
            </p>
            <button type="button" onClick={() => void finish()} className={btn}>
              Yes, connect
            </button>
            <button
              type="button"
              onClick={() => setState("cancelled")}
              className="mt-2 w-full rounded-xl py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-border"
            >
              Cancel
            </button>
          </>
        ) : state === "cancelled" ? (
          <p className="text-sm text-ink-soft">Nothing was connected. You can close this page.</p>
        ) : state === "done" ? (
          <>
            <p className="font-display text-lg font-bold text-ink">You're signed in.</p>
            <p className="mt-2 text-sm text-ink-soft">Go back to {chatName}, it's already signed in.</p>
            <button type="button" onClick={() => window.close()} className={btn}>
              Back to the chat
            </button>
          </>
        ) : (
          <>
            <p className="font-display text-lg font-bold text-ink">We couldn't connect the chat</p>
            <p className="mt-2 text-sm text-ink-soft">You're signed in. Go back to the chat and tap Sign in once more.</p>
            <button type="button" onClick={() => window.close()} className={btn}>
              Back to the chat
            </button>
          </>
        )}
      </div>
    </div>
  );
}
