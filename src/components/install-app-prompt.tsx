import { useEffect, useState } from "react";
import { APP_STORE_URL } from "@/lib/app-store";
import { Download, Share, PlusSquare, X } from "lucide-react";

import { useSession } from "@/lib/auth";
import { isStandalone } from "@/lib/push-client";

const DISMISS_KEY = "rce.install-prompt-dismissed-at";
/** Re-invite riders later the same day when background reliability matters. */
const SNOOZE_MS = 6 * 60 * 60 * 1000;

type BipEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && "ontouchend" in document);
}

function isMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  return isIos() || /Android|Mobile/i.test(navigator.userAgent);
}

type InstallAppPromptProps = {
  /** Private shared routes can invite guests without requiring an account. */
  allowSignedOut?: boolean;
  storageKey?: string;
  continueLabel?: string;
  description?: string;
};

/**
 * Invites signed-in riders on a phone to install the Rider Hub.
 * Android/Chrome uses the native install prompt; iOS gets the App Store link.
 */
export function InstallAppPrompt({
  allowSignedOut = false,
  storageKey = DISMISS_KEY,
  continueLabel = "Not now",
  description,
}: InstallAppPromptProps = {}) {
  const { user, loading } = useSession();
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [deferred, setDeferred] = useState<BipEvent | null>(null);
  const [showIosSheet, setShowIosSheet] = useState(false);

  useEffect(() => {
    setMobile(isMobile());
    setIos(isIos());
    setInstalled(isStandalone());
    let dismissedAt = 0;
    try {
      dismissedAt = Number(window.localStorage.getItem(storageKey) ?? 0);
    } catch {
      // A blocked storage area must never prevent the route from opening.
    }
    setDismissed(Number.isFinite(dismissedAt) && dismissedAt > 0 && Date.now() - dismissedAt < SNOOZE_MS);
    setReady(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BipEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [storageKey]);

  function dismiss() {
    setDismissed(true);
    setShowIosSheet(false);
    try {
      window.localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // The visual dismissal still applies for this open page.
    }
  }

  async function install() {
    if (ios) {
      window.open(APP_STORE_URL, "_blank", "noopener");
      return;
    }
    if (!deferred) {
      setShowIosSheet(true);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "accepted") setInstalled(true);
  }

  if ((!allowSignedOut && (loading || !user)) || !ready || !mobile || installed || dismissed) return null;

  return (
    <>
      <div
        className="fixed inset-x-0 z-30 mx-auto w-full max-w-md px-3 md:hidden"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 68px)" }}
      >
        <div className="relative rounded-3xl bg-ink p-4 text-white shadow-2xl ring-1 ring-black/20">
          <button
            type="button"
            aria-label="Dismiss"
            onClick={dismiss}
            className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full text-white/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-cherry">
              <Download className="h-6 w-6" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="font-display text-base font-bold">Get the Rider Hub app</p>
              <p className="mt-0.5 text-xs opacity-75">
                {description ?? (ios
                  ? "Free on the App Store for iPhone"
                  : "Race-day alerts, routes and your entry, one tap away")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={install}
            className="mt-3.5 w-full rounded-2xl bg-cherry py-3 text-sm font-bold text-white"
          >
            {ios ? "Download on the App Store" : "Install the app"}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="mt-1.5 w-full py-1 text-[11px] font-semibold text-white/55 hover:text-white/80"
          >
            {continueLabel}
          </button>
        </div>
      </div>

      {showIosSheet ? (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60 md:items-center md:justify-center">
          <div className="w-full rounded-t-3xl bg-card p-5 ring-1 ring-border md:max-w-sm md:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-bold text-ink">Add to your home screen</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {ios
                    ? "Safari on iPhone installs apps from the Share menu."
                    : "Use your browser menu to install the Rider Hub."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowIosSheet(false)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3">
              <li className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cherry text-xs font-bold text-white">
                  1
                </span>
                <p className="text-sm text-ink">
                  Tap the <Share className="mx-1 inline h-4 w-4 text-cherry" />
                  <span className="font-semibold">Share</span> button at the bottom of Safari.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cherry text-xs font-bold text-white">
                  2
                </span>
                <p className="text-sm text-ink">
                  Scroll down and choose{" "}
                  <PlusSquare className="mx-1 inline h-4 w-4 text-cherry" />
                  <span className="font-semibold">Add to Home Screen</span>.
                </p>
              </li>
              <li className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cherry text-xs font-bold text-white">
                  3
                </span>
                <p className="text-sm text-ink">
                  Tap <span className="font-semibold">Add</span> — the Rider Hub icon appears on
                  your home screen, and you can turn on race-day alerts from your profile.
                </p>
              </li>
            </ol>

            <button
              type="button"
              onClick={dismiss}
              className="mt-4 w-full rounded-xl bg-ink py-2.5 text-sm font-bold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
