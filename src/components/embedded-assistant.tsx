// Chat UI rendered inside the embeddable assistant iframe. No floating launcher,
// no app chrome, links open in a new tab, and the close button asks the parent
// page to hide the panel via postMessage.
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { WhatsappButton } from "@/components/whatsapp-button";
import {
  ArrowLeft,
  ArrowRight,
  MessageCircle,
  Bot,
  Check,
  Loader2,
  MessageSquareWarning,
  LogIn,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { submitFeedback } from "@/lib/feedback.functions";
import { askAppBot, sendAppQuestionToTeam } from "@/lib/app-bot.functions";
import { claimEmbedHandoff } from "@/lib/embed-handoff.functions";
import { HANDOFF_STORAGE_KEY, HANDOFF_TTL_MS, handoffChallenge, handoffCheck, isHandoffCode, newHandoffVerifier } from "@/lib/embed-handoff";
import { embedThemeVars } from "@/lib/embed-theme";
import { AiConsentNotice, AiReplyNote, useAiConsent } from "@/lib/ai-consent";
import { getSessionId } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";

const WA_NUMBER = "27818180179";
export function eventWaLink(eventName?: string) {
  const text = eventName ? `Hi, I have a question about ${eventName}: ` : "Hi, I have a question: ";
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

export const EVENT_STARTERS = [
  "When do I collect my number?",
  "Where do I park?",
  "Where are the waterpoints?",
  "What should I pack?",
];

const categories = [
  { value: "issue", label: "Something's broken" },
  { value: "question", label: "Question" },
  { value: "suggestion", label: "Suggestion" },
  { value: "other", label: "Other" },
] as const;

const STARTERS = [
  "When is my next event?",
  "Where do I find my tent?",
  "How do I link my entry?",
  "What should I pack?",
];

const GREETING =
  "Hi 👋 I'm the Red Cherry assistant. Ask me anything about using the app, or about any of our events — schedules, routes, venues, kit lists, your entry, your tent.";

type ChatMsg = { role: "user" | "assistant"; content: string; followUps?: string[]; needsSignIn?: boolean };
type ReportDraft = { open: boolean; category: (typeof categories)[number]["value"]; message: string; name: string; email: string };
const EMPTY_REPORT: ReportDraft = { open: false, category: "issue", message: "", name: "", email: "" };
type SavedChat = {
  savedAt: number;
  messages: ChatMsg[];
  input: string;
  report: ReportDraft;
  pendingAiQ: string | null;
  resumeQuestion: string | null;
};
const SAVE_TTL_MS = 24 * 60 * 60 * 1000;

function loadChat(key: string): SavedChat | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw) as SavedChat;
    if (!v || typeof v.savedAt !== "number" || Date.now() - v.savedAt > SAVE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return v;
  } catch {
    return null;
  }
}

type Handoff = { verifier: string; check: string; started: number };
function readHandoff(): Handoff | null {
  try {
    const raw = sessionStorage.getItem(HANDOFF_STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { verifier?: unknown; check?: unknown; started?: unknown };
    if (!isHandoffCode(v.verifier) || typeof v.check !== "string" || typeof v.started !== "number" || Date.now() - v.started > HANDOFF_TTL_MS) return null;
    return { verifier: v.verifier, check: v.check, started: v.started };
  } catch {
    return null;
  }
}
function writeHandoff(v: Handoff | null) {
  try {
    if (v) sessionStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify(v));
    else sessionStorage.removeItem(HANDOFF_STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
}

export type AssistantTheme = "pep" | "gravduro";

/**
 * With `event`, the chat is scoped to one event. On the standalone /ask/$eventId
 * page it shows a back-to-event link; with `embedded` (website iframe) it keeps
 * the Close button instead.
 */
export function EmbeddedAssistant({
  event,
  embedded = false,
  theme,
}: { event?: { id: string; name: string }; embedded?: boolean; theme?: AssistantTheme } = {}) {
  const ask = useServerFn(askAppBot);
  const toTeam = useServerFn(sendAppQuestionToTeam);
  const claim = useServerFn(claimEmbedHandoff);
  const ai = useAiConsent();
  const storageKey = `rca-chat:${event?.id ?? "global"}`;
  const pep = theme === "pep";
  const gravduro = theme === "gravduro";

  const [pendingAiQ, setPendingAiQ] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [report, setReport] = useState<ReportDraft>(EMPTY_REPORT);
  const [resumeQuestion, setResumeQuestion] = useState<string | null>(null);
  const [escalated, setEscalated] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [handoff, setHandoff] = useState<Handoff | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resumingRef = useRef(false);

  // Restore the conversation, drafts and pending questions after a page change or reload.
  useEffect(() => {
    const saved = loadChat(storageKey);
    if (saved) {
      setMessages(Array.isArray(saved.messages) ? saved.messages.slice(-30) : []);
      setInput(saved.input ?? "");
      setReport({ ...EMPTY_REPORT, ...(saved.report ?? {}) });
      setPendingAiQ(saved.pendingAiQ ?? null);
      setResumeQuestion(saved.resumeQuestion ?? null);
    }
    setHandoff(readHandoff());
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const empty = !messages.length && !input && !report.open && !report.message && !pendingAiQ && !resumeQuestion;
      if (empty) localStorage.removeItem(storageKey);
      else {
        const v: SavedChat = { savedAt: Date.now(), messages: messages.slice(-30), input, report, pendingAiQ, resumeQuestion };
        localStorage.setItem(storageKey, JSON.stringify(v));
      }
    } catch {
      /* storage blocked: the chat still works for this page */
    }
  }, [hydrated, storageKey, messages, input, report, pendingAiQ, resumeQuestion]);

  function startOver() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    setMessages([]);
    setInput("");
    setReport(EMPTY_REPORT);
    setPendingAiQ(null);
    setResumeQuestion(null);
    setEscalated(false);
  }

  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedInEmail(data.session?.user.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setSignedInEmail(session?.user.email ?? null));
    const onMsg = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "rce-embed-session") return;
      const { data } = await supabase.auth.setSession({
        access_token: String(e.data.access_token),
        refresh_token: String(e.data.refresh_token),
      });
      setSignedInEmail(data.session?.user.email ?? null);
    };
    window.addEventListener("message", onMsg);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("message", onMsg);
    };
  }, []);

  // Sign-in hand-off: poll for the one-time code until the rider finishes signing in anywhere.
  useEffect(() => {
    if (signedInEmail) {
      if (handoff) {
        writeHandoff(null);
        setHandoff(null);
      }
      return;
    }
    if (!handoff) return;
    let stopped = false;
    let busy = false;
    const check = async () => {
      if (stopped || busy) return;
      if (Date.now() - handoff.started > HANDOFF_TTL_MS) {
        writeHandoff(null);
        setHandoff(null);
        return;
      }
      busy = true;
      try {
        const res = await claim({ data: { verifier: handoff.verifier } });
        if (!stopped && res.status === "ready") {
          writeHandoff(null);
          setHandoff(null);
          const { data, error } = await supabase.auth.verifyOtp({ token_hash: res.tokenHash, type: "magiclink" });
          if (error) console.error("embed sign-in failed", error.message);
          else setSignedInEmail(data.session?.user.email ?? null);
        }
      } catch (e) {
        console.error("hand-off check failed", e);
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(() => void check(), 2000);
    const onFocus = () => void check();
    const onVis = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    void check();
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [handoff, signedInEmail, claim]);

  function startSignIn() {
    // Open the window inside the tap (popup blockers), then point it at the connect page.
    const phone = window.matchMedia("(max-width: 639px), (pointer: coarse)").matches;
    const win = phone ? window.open("", "_blank") : window.open("", "rce-embed-connect", "width=480,height=720");
    void (async () => {
      const verifier = newHandoffVerifier();
      const h = await handoffChallenge(verifier);
      const v: Handoff = { verifier, check: await handoffCheck(h), started: Date.now() };
      writeHandoff(v);
      setHandoff(v);
      const qs = new URLSearchParams({ h });
      if (theme) qs.set("theme", theme);
      const url = `${window.location.origin}/embed/connect?${qs.toString()}`;
      if (win) win.location.href = url;
      else window.open(url, "_blank");
    })();
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: hydrated ? "smooth" : "auto" });
  }, [messages, thinking, hydrated]);

  async function sendToTeam(q: string) {
    // "Not now" on the AI: the question still reaches the Red Cherry team, never the AI.
    setMessages((m) => [...m, { role: "user", content: q }]);
    setInput("");
    let content = "Thanks, your question has gone to the Red Cherry team. Sign in so we can reply to you, or WhatsApp us for a quicker answer.";
    try {
      await toTeam({ data: { question: q, ...(event ? { eventId: event.id } : {}) } });
    } catch (e) {
      console.error("send to team failed", e);
      content = "Sorry, that didn't send. Please try again in a moment.";
    }
    setMessages((m) => [...m, { role: "assistant", content }]);
  }

  async function sendQuestion(qRaw: string, consented = false) {
    const q = qRaw.trim();
    if (!q || thinking) return;
    if (!consented && ai.consent === "declined") {
      void sendToTeam(q);
      return;
    }
    if (!consented && ai.consent !== "allowed") {
      // Nothing goes to the AI service until the rider allows it.
      setPendingAiQ(q);
      return;
    }
    const history = messages.slice(-8).map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setThinking(true);
    try {
      const res = await ask({ data: { question: q, history, sessionId: getSessionId(), ...(event ? { eventId: event.id } : {}) } });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.answer, followUps: res.followUps ?? [], needsSignIn: res.needsSignIn === true },
      ]);
      if (res.needsSignIn === true) setResumeQuestion(q);

      if (res.needsAdmin) {
        setReport((r) => ({ ...r, open: true }));
        setEscalated(true);
      }
    } catch (e) {
      console.error("assistant failed", e);
      setEscalated(true);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "Sorry — I couldn't answer that just now. Please try again, or use *Report a problem* below.",
        },
      ]);
    } finally {
      setThinking(false);
      const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
      if (!touch) inputRef.current?.focus();
    }
  }

  // Once signed in, ask the question they asked before signing in, once, with no retyping.
  useEffect(() => {
    if (!hydrated || !signedInEmail || !resumeQuestion || thinking || resumingRef.current) return;
    resumingRef.current = true;
    const q = resumeQuestion;
    setResumeQuestion(null);
    void sendQuestion(q).finally(() => {
      resumingRef.current = false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, signedInEmail, resumeQuestion, thinking]);

  const transcript = messages
    .map((m) => `${m.role === "user" ? "Rider" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  function closePanel() {
    if (typeof window !== "undefined" && window.parent !== window) {
      window.parent.postMessage({ type: "red-cherry-assistant-close" }, "*");
    }
  }

  const title = gravduro ? "Ask GravDuro" : pep ? "Ask PE PLETT" : event ? `Ask about ${event.name}` : "Ask Red Cherry";
  const subtitle = gravduro ? "Stages, times, entries, the Kop" : pep ? "Times, routes, packing, your entry" : event ? "Times, parking, routes, your entry" : <>App help &amp; event questions</>;
  const greeting = gravduro
    ? "Hi 👋 I'm the GravDuro assistant. Ask me about the route, the timed stages, race-day times or your own entry."
    : event
    ? `Hi 👋 I'm the ${pep ? "M&G Investments PE PLETT" : event.name} assistant. Ask me about times, routes, packing or your own entry.`
    : GREETING;

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden bg-card shadow-xl" style={embedThemeVars(theme)}>
      <div className="flex items-start justify-between gap-3 border-b border-border bg-card p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2">
          {event && !embedded ? (
            <Link to="/my-events/$eventId" params={{ eventId: event.id }} aria-label="Back to event" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-ink">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          ) : null}
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cherry text-white"
            style={pep ? { backgroundColor: "#73C26D", color: "#043E40" } : gravduro ? { backgroundColor: "var(--primary)", color: "var(--primary-foreground)" } : undefined}
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-base font-bold">{title}</h2>
            <p className="text-[11px] text-ink-soft">{subtitle}</p>
          </div>
        </div>
        {event && !embedded ? null : (
        <button
          type="button"
          aria-label="Close"
          onClick={closePanel}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-secondary"
        >
          <X className="h-4 w-4" />
        </button>
        )}
      </div>

      <div ref={listRef} className="min-w-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-4">
        <div className="max-w-[85%] rounded-2xl bg-secondary px-3 py-2 text-sm text-ink">{greeting}</div>

        {messages.length === 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {(event ? EVENT_STARTERS : STARTERS).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void sendQuestion(s)}
                className="max-w-full truncate rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-border hover:text-cherry"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        {messages.map((m, i) => (
          <div
            key={i}
            style={{ overflowWrap: "anywhere" }}
            className={
              m.role === "user"
                ? "ml-auto w-fit max-w-[85%] min-w-0 break-words rounded-2xl bg-cherry px-3 py-2 text-sm text-white"
                : "w-fit max-w-[85%] min-w-0 break-words rounded-2xl bg-secondary px-3 py-2 text-sm text-ink"
            }
          >
            {m.role === "user" ? (
              <p className="whitespace-pre-line">{m.content}</p>
            ) : (
              <div className="min-w-0 space-y-2 [&_a]:font-semibold [&_a]:break-words [&_a]:text-cherry [&_a]:underline [&_li]:ml-4 [&_li]:list-disc [&_pre]:overflow-x-auto [&_strong]:font-bold [&_table]:block [&_table]:overflow-x-auto">
                <ReactMarkdown
                  components={{
                    a: ({ href, children }) => {
                      const to = typeof href === "string" ? href : "";
                      if (to === "/auth" || to.startsWith("/auth?") || to.startsWith("/auth#")) {
                        return (
                          <button
                            type="button"
                            onClick={startSignIn}
                            className="inline-flex max-w-full items-center gap-1 rounded-full bg-cherry px-3 py-1 text-xs font-semibold !text-white no-underline"
                          >
                            <span className="line-clamp-1">{children}</span>
                            <ArrowRight className="h-3 w-3 shrink-0" />
                          </button>
                        );
                      }
                      if (to.startsWith("/")) {
                        const url = `${typeof window !== "undefined" ? window.location.origin : ""}${to}`;
                        return (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 rounded-full bg-cherry px-3 py-1 text-xs font-semibold !text-white no-underline"
                          >
                            <span className="line-clamp-1">{children}</span>
                            <ArrowRight className="h-3 w-3 shrink-0" />
                          </a>
                        );
                      }
                      return (
                        <a href={to} target="_blank" rel="noopener noreferrer">
                          {children}
                        </a>
                      );
                    },
                  }}
                >
                  {m.content}
                </ReactMarkdown>
                {m.needsSignIn && !signedInEmail ? (
                  <button
                    type="button"
                    onClick={startSignIn}
                    className="inline-flex items-center gap-1.5 rounded-full bg-cherry px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <LogIn className="h-3.5 w-3.5" /> Sign in to see your answer
                  </button>
                ) : null}
<AiReplyNote />
              </div>
            )}
          </div>
        ))}

        {!thinking && messages.length > 0
          ? (() => {
              const last = messages[messages.length - 1];
              if (!last || last.role !== "assistant" || !last.followUps?.length) return null;
              return (
                <div className="flex flex-wrap gap-2 pt-1">
                  {last.followUps.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void sendQuestion(s)}
                      className="max-w-full rounded-full bg-background px-3 py-1.5 text-left text-xs font-semibold text-ink-soft ring-1 ring-border hover:text-cherry"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              );
            })()
          : null}

        {event && escalated && !thinking ? (
          <a href={eventWaLink(event.name)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
            <MessageCircle className="h-4 w-4" /> Chat to us on WhatsApp
          </a>
        ) : null}

        {thinking ? (
          <div className="flex max-w-[60%] items-center gap-2 rounded-2xl bg-secondary px-3 py-2 text-sm text-ink-soft">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
          </div>
        ) : null}

        {signedInEmail ? (
          <p className="pt-1 text-center text-[11px] text-ink-soft">
            Signed in as <span className="font-bold">{signedInEmail}</span>
          </p>
        ) : (
          <p className="pt-1 text-center text-[11px] text-ink-soft">
            <button
              type="button"
              onClick={startSignIn}
              className="font-bold text-cherry underline underline-offset-2"
            >
              Sign in
            </button>{" "}
            {handoff
              ? `Signing in… check code ${handoff.check}`
              : "with your Rider Hub account to ask about your own entry, tent or balance."}
          </p>
        )}
      </div>

      <div className="min-w-0 max-h-[62%] shrink-0 overflow-y-auto overflow-x-hidden border-t border-border p-3">
<AiConsentNotice
          consent={ai.consent === "allowed" ? "allowed" : pendingAiQ && ai.consent === "declined" ? null : ai.consent}
          onAllow={() => {
            ai.allow();
            const q = pendingAiQ;
            setPendingAiQ(null);
            if (q) void sendQuestion(q, true);
          }}
          onDecline={() => {
            ai.decline();
            const q = pendingAiQ;
            setPendingAiQ(null);
            if (q) void sendToTeam(q);
          }}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex min-w-0 items-center gap-2"
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question…"
            className="min-w-0 flex-1 rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cherry/40"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
            aria-label="Send"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cherry text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setReport((r) => ({ ...r, open: !r.open }))}
            className="inline-flex min-w-0 items-center gap-1 text-[11px] font-semibold text-ink-soft hover:text-cherry"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {report.open ? "Hide report form" : "Report a problem instead"}
            </span>
          </button>
          {messages.length > 0 ? (
            <button type="button" onClick={startOver} className="shrink-0 text-[11px] font-semibold text-ink-soft underline underline-offset-2 hover:text-cherry">
              Start over
            </button>
          ) : null}
          {escalated && !event ? (
            <div className="shrink-0">
              <WhatsappButton context="the Rider Hub app" size="sm" />
            </div>
          ) : null}
          {event ? (
            <a href={eventWaLink(event.name)} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[11px] font-semibold text-ink-soft underline underline-offset-2 hover:text-cherry">
              Still stuck? WhatsApp us
            </a>
          ) : null}
        </div>

        {report.open ? (
          <ReportForm
            transcript={transcript}
            draft={report}
            onChange={(patch) => setReport((r) => ({ ...r, ...patch }))}
          />
        ) : null}
      </div>
    </div>
  );
}

function ReportForm({
  transcript,
  draft,
  onChange,
}: {
  transcript: string;
  draft: ReportDraft;
  onChange: (patch: Partial<ReportDraft>) => void;
}) {
  const send = useServerFn(submitFeedback);
  const { category, message, name, email } = draft;
  const setCategory = (v: ReportDraft["category"]) => onChange({ category: v });
  const setMessage = (v: string) => onChange({ message: v });
  const setName = (v: string) => onChange({ name: v });
  const setEmail = (v: string) => onChange({ email: v });
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError("Please add a little more detail.");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const body = transcript
        ? `${message.trim()}\n\n--- assistant conversation ---\n${transcript}`.slice(0, 4000)
        : message.trim();
      await send({
        data: {
          message: body,
          category,
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          page_path: typeof window !== "undefined" ? window.location.href : "",
          user_agent:
            typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 400) : undefined,
        },
      });
      setStatus("done");
      setMessage("");
    } catch {
      setStatus("error");
      setError("Couldn't send that. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-2xl bg-secondary px-3 py-3 text-sm">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-cherry text-white">
          <Check className="h-4 w-4" />
        </span>
        <span className="font-semibold">Thanks — the Red Cherry team has it.</span>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-2 border-t border-border pt-3">
      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategory(c.value)}
            className={
              category === c.value
                ? "rounded-full bg-cherry px-2.5 py-1 text-[11px] font-bold text-white"
                : "rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-ink-soft"
            }
          >
            {c.label}
          </button>
        ))}
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        placeholder="Tell us what happened…"
        className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cherry/40"
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cherry/40"
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          placeholder="Email"
          className="rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cherry/40"
        />
      </div>
      {error ? <p className="text-xs font-semibold text-cherry">{error}</p> : null}
      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex items-center gap-2 rounded-full bg-cherry px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
      >
        {status === "sending" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        Send report
      </button>
    </form>
  );
}
