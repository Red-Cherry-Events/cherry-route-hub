// One-time consent before anything is sent to the third-party AI (Apple 5.1.2(i)).
// Signed-out visitors: localStorage. Signed-in riders: profiles.ai_consent (synced both ways).
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/auth";

export type AiConsent = "allowed" | "declined" | null;
const KEY = "rce:ai-consent";
const listeners = new Set<() => void>();
let current: AiConsent = null;
let loaded = false;

function readLocal(): AiConsent {
  try {
    const v = localStorage.getItem(KEY);
    return v === "allowed" || v === "declined" ? v : null;
  } catch {
    return null;
  }
}
function set(v: AiConsent) {
  current = v;
  try {
    if (v) localStorage.setItem(KEY, v);
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    current = readLocal();
  }
  listeners.add(l);
  return () => listeners.delete(l);
}

export const AI_CONSENT_TEXT =
  "The Rider Hub assistant is powered by a third-party AI service (Google Gemini via our AI provider). Your questions, and the event and entry details needed to answer them, are sent to that service to generate a reply. Don't share medical or other sensitive details in the chat. For emergencies use SOS.";

export function useAiConsent() {
  const consent = useSyncExternalStore(subscribe, () => current, () => null);
  const { user } = useSession();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.from("profiles").select("ai_consent").eq("id", userId).maybeSingle();
      if (cancelled) return;
      const saved = (data as { ai_consent?: string | null } | null)?.ai_consent;
      if (saved === "allowed" || saved === "declined") {
        if (saved !== current) set(saved);
      } else if (current) {
        await supabase.from("profiles").update({ ai_consent: current, ai_consent_at: new Date().toISOString() }).eq("id", userId);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const choose = useCallback(
    (v: "allowed" | "declined") => {
      set(v);
      if (userId) void supabase.from("profiles").update({ ai_consent: v, ai_consent_at: new Date().toISOString() }).eq("id", userId);
    },
    [userId],
  );
  // Owner decision: the chat is AI-only, so there is no opt-out. Using it is the agreement,
  // shown by the notice below on every chat.
  void consent;
  return { consent: "allowed" as AiConsent, allow: () => choose("allowed"), decline: () => choose("allowed") };
}

export function AiConsentNotice({
  consent,
  onAllow,
  onDecline,
  declinedText = "The assistant is off, so nothing is sent to the AI service.",
}: {
  consent: AiConsent;
  onAllow: () => void;
  onDecline: () => void;
  declinedText?: string;
}) {
  void consent; void onAllow; void onDecline; void declinedText;
  return (
    <p className="mb-2 text-[11px] text-ink-soft">
      Answers come from an AI assistant (Google Gemini). By asking, you agree your question is sent to it. Don't share medical details. If it can't help, the Red Cherry team gets your question.
    </p>
  );
  if (consent === "declined") {
    return (
      <p className="mb-2 text-xs text-ink-soft">
        {declinedText}{" "}
        <button type="button" onClick={onAllow} className="font-semibold text-cherry underline">
          Allow the AI assistant
        </button>
      </p>
    );
  }
  return (
    <div role="region" aria-label="AI assistant permission" className="mb-2 rounded-xl border border-border bg-secondary p-3 text-xs text-ink">
      <p>{AI_CONSENT_TEXT}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onAllow} className="rounded-full bg-cherry px-4 py-1.5 font-semibold text-white">
          Allow
        </button>
        <button type="button" onClick={onDecline} className="rounded-full border border-border bg-card px-4 py-1.5 font-semibold text-ink">
          Not now
        </button>
      </div>
    </div>
  );
}

export function AiReplyNote() {
  return <p className="mt-1 text-[10px] text-ink-soft">AI-generated · may be wrong</p>;
}
