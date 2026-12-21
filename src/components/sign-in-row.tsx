import { Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";

/**
 * The one inline sign-in prompt for guests: a single compact row, so the page's
 * own content stays on the first screen. Pages that show it are listed in
 * app-shell.tsx, which then hides the floating sign-in bar (one prompt per screen).
 */
export function SignInRow({
  next,
  title = "Entered an event?",
  body = "Sign in for your race pack, tent number and event chat.",
}: {
  next: string;
  title?: string;
  body?: string;
}) {
  return (
    <Link
      to="/auth"
      search={{ next }}
      data-track-action="sign_in_row"
      className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-sm ring-1 ring-border transition active:scale-[0.99]"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-cherry-deep">
        <LogIn className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-bold text-ink">{title}</span>
        <span className="block text-xs text-ink-soft">{body}</span>
      </span>
      <span className="shrink-0 rounded-full cherry-gradient px-3.5 py-2 text-xs font-bold text-white">Sign in</span>
    </Link>
  );
}
