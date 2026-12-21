import { useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { ChevronRight, ExternalLink } from "lucide-react";
import type { FeedPost } from "@/lib/mock-data";
import { appPathFromUrl } from "@/lib/app-links";

const URL_RE = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g;
const IS_URL = /^https?:\/\//;

/** Posts longer than this open collapsed, so one long notice can't bury the feed. */
const COLLAPSE_CHARS = 320;
const COLLAPSE_LINES = 7;

/** First link found in the post (explicit source link wins). */
export function postLink(post: Pick<FeedPost, "body" | "sourceUrl">): string | null {
  if (post.sourceUrl) return post.sourceUrl;
  const m = post.body.match(URL_RE);
  return m?.[0] ?? null;
}

/** Body text with any trailing "Read the full article: <url>" line removed. */
function cleanBody(body: string): string {
  return body
    .replace(/\n*\s*Read (?:the )?full article:?\s*https?:\/\/\S+\s*$/i, "")
    .trim();
}

/**
 * A link that stays inside the app when it points at a Rider Hub page, and
 * opens a new tab for everything else.
 */
function SmartLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const path = appPathFromUrl(href);
  if (!path) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    void router.navigate({ href: path });
  };
  return (
    <a href={path} onClick={open} className={className}>
      {children}
    </a>
  );
}

/** Renders post body with inline URLs turned into clickable links. */
export function FeedPostBody({ post }: { post: Pick<FeedPost, "body" | "sourceUrl"> }) {
  const body = cleanBody(post.body);
  const link = postLink(post);
  const parts = body.split(URL_RE);
  const long = body.length > COLLAPSE_CHARS || body.split("\n").length > COLLAPSE_LINES;
  const [open, setOpen] = useState(false);
  const inApp = link ? appPathFromUrl(link) !== null : false;

  return (
    <>
      <p
        className={`mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-soft [overflow-wrap:anywhere] ${
          long && !open ? "line-clamp-6" : ""
        }`}
      >
        {parts.map((part, i) =>
          IS_URL.test(part) ? (
            <SmartLink key={i} href={part} className="font-semibold text-primary underline underline-offset-2">
              {part.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </SmartLink>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
        {long ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="text-xs font-semibold text-cherry"
          >
            {open ? "Show less" : "Read more"}
          </button>
        ) : null}
        {link ? (
          <SmartLink
            href={link}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground"
          >
            {inApp ? (
              <>
                Open in Rider Hub <ChevronRight className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Read the full article <ExternalLink className="h-3.5 w-3.5" />
              </>
            )}
          </SmartLink>
        ) : null}
      </div>
    </>
  );
}
