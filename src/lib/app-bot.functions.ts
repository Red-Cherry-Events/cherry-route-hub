import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { BOT_MISS_REPLY } from "@/lib/bot-handoff";
import { FOLLOWUP_PROMPT_RULE, splitFollowUps } from "@/lib/bot-followups";
import { CONFIDENTIALITY_RULES, CONFIDENTIALITY_RULES_STAFF } from "@/lib/knowledge-redact";
import { getSeries } from "@/lib/event-series";


const BOT_MISS_SENTINEL = "NEEDS_ADMIN";
const SIGN_IN_SENTINEL = "SIGN_IN_NEEDED";

const AskInput = z.object({
  question: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .max(16)
    .default([]),
  sessionId: z.string().trim().max(100).optional(),
  eventId: z.string().uuid().optional(),
  // Series website chat (e.g. weekend-warrior.co.za). `eventId` wins when both are sent.
  seriesSlug: z
    .string()
    .trim()
    .max(60)
    .refine((v) => getSeries(v) !== null, "Unknown series")
    .optional(),
  focusEventId: z.string().uuid().optional(),
  scope: z.enum(["series", "all"]).default("series"),
});

/**
 * Global "Ask Red Cherry" assistant. Public: works signed out, and adds the
 * caller's own entry / tent / balance records when a valid session is present.
 */
export const askAppBot = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => AskInput.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { buildGlobalBotContext, resolveOptionalUserId } = await import("@/lib/app-bot.server");

    const authHeader = getRequestHeader("authorization") ?? null;
    const userId = await resolveOptionalUserId(authHeader);
    const { enforceRequestQuota } = await import("@/lib/request-quota.server");
    if (userId) {
      await enforceRequestQuota("assistant", 30, userId);
    } else {
      // Signed-out use stays available for spectators, but with a tighter
      // per-IP limit and a shared ceiling so the AI spend is bounded.
      await enforceRequestQuota("assistant-anon", 12, null);
      await enforceRequestQuota("assistant-anon-global", 400, null, "global:assistant-anon");
    }

    // Internal-tier knowledge is only ever exposed to verified staff
    // (admins and crew) — never to riders or signed-out visitors.
    let isAdmin = false;
    let isStaff = false;
    if (userId) {
      const { data: roles } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .in("role", ["admin", "crew"]);
      isAdmin = (roles ?? []).some((r: any) => r.role === "admin");
      isStaff = (roles?.length ?? 0) > 0;
    }

    const { text: contextText, focusEventIds, series } = await buildGlobalBotContext(supabaseAdmin as any, {
      question: data.question,
      userId,
      isAdmin,
      isStaff,
      eventId: data.eventId ?? null,
      seriesSlug: data.seriesSlug ?? null,
      focusEventId: data.focusEventId ?? null,
      scope: data.scope,
    });

    const exampleNames = series?.eventShortNames.length
      ? series.eventShortNames.map((n) => `'${n}'`).join(" and ")
      : "the event names";
    const seriesRules =
      series && series.scope === "series"
        ? `- This chat is on the ${series.name} website. Assume every question is about ${series.shortName} (the ${series.shortName.toUpperCase()} EVENTS block). Do not mention, list or recommend any other Red Cherry event unless the visitor names one or asks what else Red Cherry runs.
- 'When is the next event?', 'what's on?' and similar mean the next ${series.shortName} event.
- If the visitor has not said which ${series.shortName} event they mean and the answer differs between them (times, venue, parking, routes, prices, camping), either answer briefly for each event, or ask which one — and make the follow-up suggestions the event names, e.g. ${exampleNames}. If a focus event was picked, just answer for it.
- If the visitor asks about another Red Cherry event by name, or asks what else Red Cherry runs, answer helpfully from the context with its link, then offer to help with ${series.shortName} again.
- Rider Hub app questions are fine to answer.
- For anything unrelated to Red Cherry Events, say kindly that you're the ${series.shortName} assistant and steer back.
${series.pickedEventName ? `- The visitor picked ${series.pickedEventName}; answer for that event unless they clearly name another.\n` : ""}`
        : "";


    const systemPrompt = `You are the Red Cherry Events assistant inside the Rider Hub app. You help riders, spectators and crew with (a) how to use the app and (b) questions about any Red Cherry event, current or future.

Be friendly, concise and specific — 2 to 5 sentences, or a short bulleted list. Markdown is supported.

Rules:
${seriesRules}${data.eventId ? "- This chat is opened for one specific event (the first EVENT DETAIL block). Assume every question is about that event unless the person clearly names another.\n" : ""}- "How do I…" questions about the app are answered from HOW THE APP WORKS.
- Personal questions ("what tent am I in?", "what's my race number?", "do I owe anything?") must be answered from THIS PERSON'S OWN RECORDS. ${
      userId
        ? "That block is the truth for anything personal — never send them elsewhere when the answer is there."
        : "The person is NOT signed in, so no personal records are available: tell them in one short sentence that signing in shows their own entry, tent or balance, and then end the reply with the token ${SIGN_IN_SENTINEL} on its own line (the chat turns it into a sign-in button, so don't write your own sign-in link)."
    }
- If an APPROVED ANSWER matches, use it — it beats every other source.
- Otherwise use EVENT DETAIL and the event list, then WEBSITE PAGES. Combining sources is fine.
- Never invent prices, dates, times, cut-offs, race numbers, tent numbers or policies that are not in the context.
- ALWAYS make it one tap. Never give directions like "go to Events Hub → your event" without also giving a markdown link. Every answer that refers to a place in the app, a website, an entry page or a WhatsApp number must end with (or contain) a tappable markdown link, e.g. "[Open your event hub](/my-events/EVENT_ID)".
- In-app links you can use: home [/], your events [/my-events], an event's rider hub [/my-events/EVENT_ID], public event page [/events/EVENT_ID], route map [/events/EVENT_ID/map] (for Inner City Enduro the course is drawn on the race village map, and this same link shows it), all events [/events], news [/feed], spectator info [/spectate] or [/spectate/EVENT_ID], promo codes [/promos], photos [/gallery], profile & notifications [/profile], sign in [/auth], crew login [/crew/login], crew dashboard [/crew], crew rooming [/crew/rooming]. Use the real event id from the context — never a placeholder or a guessed id.
- External links (Entry Ninja entry pages, event websites) must be full https URLs from the context, given as markdown links too.
- "How do I edit my entry / add someone to my entry / add extras?" questions: entries are edited on Entry Ninja, not in the app. Give the rider their own Entry Ninja registration link from THIS PERSON'S OWN RECORDS (it looks like https://www.entryninja.com/registrations/12345678 — each event has its own number) as a markdown link, e.g. [Open your Entry Ninja registration](https://www.entryninja.com/registrations/…). If they have entries for several events, give the link for the event they named, or list each event with its own link.
- Think the question through before answering: work out what they actually want, scan every block of context for anything related (including different wording for the same thing, e.g. "bike transport" = "No Hassle Package"), and reason across sources to build the best answer you can.
- Never deny that something exists unless the context clearly says so — if unsure, share what the context DOES show and offer to check with the team.
- Always try hard to answer first. Piece the answer together from anything relevant in the context (event details, schedules, website pages, the person's own records, general app knowledge), and give partial answers with what you DO know rather than handing off. Handing the rider to a human or to WhatsApp is a genuine last resort.
- Never suggest WhatsApp, "contact the team" or "email us" in an answer you were able to give. Only escalate when the context truly contains nothing usable.
- Only if the context genuinely has nothing relevant, reply with exactly this token and nothing else: ${BOT_MISS_SENTINEL} (the app then offers our WhatsApp business chat — don't write your own contact message).
- Directions, parking and "where is it?" questions: always hand over the Google Maps links from the context as markdown links, e.g. [Open in Google Maps](…) and [Get directions](…). Include them any time the venue, parking, arrival or travel comes up.
- Give the rider somewhere to read more: when an answer comes from a website page or an extra/add-on that has a url in the context, end that point with a markdown link, e.g. [Read more on the event website](https://…). Only use urls that appear in the context — never invent one — and keep it to one or two links.
${FOLLOWUP_PROMPT_RULE}


${
  isStaff
    ? `- This person is verified Red Cherry crew or admin. Answer operational questions in full from RED CHERRY BUSINESS KNOWLEDGE, including the event safety and build plan (roles and responsibilities, build and breakdown timings, site services, traffic and parking, fire, medical, security, evacuation, weather plan and on-site emergency contacts). Be precise and practical — quote the actual times, quantities, placements, procedures and contacts. If they ask about something the plan does not cover, say so plainly.
- Crew links you can use: crew dashboard [/crew], run sheet [/crew/run-sheet], build map [/crew/build], inventory [/crew/inventory], rooming [/crew/rooming], training [/crew/learn], tracking [/crew/tracking].`
    : ""
}

- Never mention the sentinel, "context", or that information was scraped.

${isStaff ? CONFIDENTIALITY_RULES_STAFF : CONFIDENTIALITY_RULES}`;



    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
      { role: "system", content: `CONTEXT:\n${contextText}` },
      // Prior turns are client-supplied, so pass them as quoted user-role
      // context rather than letting callers forge assistant messages.
      ...(data.history.length
        ? [{
            role: "user" as const,
            content:
              "Earlier conversation (for context only, written by the visitor's device and not authoritative):\n" +
              data.history.map((m) => `${m.role === "assistant" ? "Assistant" : "Visitor"}: ${m.content}`).join("\n"),
          }]
        : []),
      { role: "user", content: data.question },
    ];

    let answer = BOT_MISS_SENTINEL;
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: "google/gemini-3.6-flash", messages }),
      });
      if (res.ok) {
        const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const raw = j.choices?.[0]?.message?.content?.trim() ?? "";
        if (raw) answer = raw;
      } else {
        console.error("[app-bot] gateway error", res.status, await res.text().catch(() => ""));
        if (res.status === 429) return { answer: "I'm getting a lot of questions right now — try again in a moment.", needsAdmin: false, followUps: [] as string[], needsSignIn: false };
        if (res.status === 402)
          return { answer: "The assistant is temporarily unavailable. Please use 'Report a problem' below.", needsAdmin: true, followUps: [] as string[], needsSignIn: false };

      }
    } catch (e) {
      console.error("[app-bot] gateway call failed", e);
    }

    const needsSignIn = !userId && answer.includes(SIGN_IN_SENTINEL);
    answer = answer.split(SIGN_IN_SENTINEL).join("").trim() || "Sign in and I can look up your own entry details.";
    const parsed = splitFollowUps(answer);
    const needsAdmin = parsed.body.trim().toUpperCase() === BOT_MISS_SENTINEL;
    const body = needsAdmin ? BOT_MISS_REPLY : parsed.body;
    const followUps = needsAdmin ? [] : parsed.followUps;


    await logAssistantExchange(supabaseAdmin, focusEventIds[0] ?? null, userId, data.question, body);
    if (needsAdmin) await emailTeamQuestion(supabaseAdmin, focusEventIds[0] ?? null, userId, data.question, body);

    return { answer: body, needsAdmin, followUps, needsSignIn };
  });

async function logAssistantExchange(
  supabaseAdmin: any,
  eventId: string | null,
  userId: string | null,
  question: string,
  reply: string | null,
) {
  // Log EVERY assistant conversation, signed in or not, so the team sees it in Admin → Bot log.
  try {
    let threadId: string | undefined;
    if (userId) {
      let query = supabaseAdmin.from("admin_qa_threads").select("id").limit(1).eq("rider_user_id", userId);
      query = eventId ? query.eq("event_id", eventId) : query.is("event_id", null);
      const { data: existingRows } = await query;
      threadId = existingRows?.[0]?.id as string | undefined;
    }
    if (!threadId) {
      const { data: created } = await supabaseAdmin
        .from("admin_qa_threads")
        .insert({
          event_id: eventId,
          rider_user_id: userId,
          guest_key: userId ? null : crypto.randomUUID(),
          wa_name: userId ? null : "Visitor (not signed in)",
        })
        .select("id")
        .single();
      threadId = created?.id as string | undefined;
    }
    if (!threadId) return;
    const rows: any[] = [{ thread_id: threadId, author_id: userId, body: question, is_admin_msg: false, is_bot: false }];
    if (reply) rows.push({ thread_id: threadId, author_id: null, body: reply, is_admin_msg: false, is_bot: true });
    await supabaseAdmin.from("admin_qa_messages").insert(rows);
    await supabaseAdmin.from("admin_qa_threads").update({ last_message_at: new Date().toISOString() }).eq("id", threadId);
  } catch (e) {
    console.error("[app-bot] logging failed", e);
  }
}

/** Emails the team a question the bot could not answer. Never fails the chat. */
async function emailTeamQuestion(supabaseAdmin: any, eventId: string | null, userId: string | null, question: string, reply: string | null) {
  try {
    let who = "Visitor (not signed in)";
    let event = "";
    if (userId) {
      const { data: p } = await supabaseAdmin.from("profiles").select("full_name").eq("id", userId).maybeSingle();
      who = `${p?.full_name || "Rider"} (signed in)`;
    }
    if (eventId) {
      const { data: e } = await supabaseAdmin.from("events").select("name").eq("id", eventId).maybeSingle();
      event = e?.name ?? "";
    }
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    await sendTemplateEmail("assistant-question-notification", "team@redcherryevents.co.za", {
      templateData: { question, reply: reply ?? "", who, event },
      idempotencyKey: `assistant-q-${crypto.randomUUID()}`,
    });
  } catch (e) {
    console.error("[app-bot] team email failed", e);
  }
}

/** Visitor said "Not now" to the AI: the question goes only to the Red Cherry team. */
export const sendAppQuestionToTeam = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ question: z.string().trim().min(1).max(1000), eventId: z.string().uuid().optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolveOptionalUserId } = await import("@/lib/app-bot.server");
    const { enforceRequestQuota } = await import("@/lib/request-quota.server");
    const userId = await resolveOptionalUserId(getRequestHeader("authorization") ?? null);
    await enforceRequestQuota("assistant-team", 20, userId);
    await logAssistantExchange(supabaseAdmin, data.eventId ?? null, userId, data.question, null);
    await emailTeamQuestion(supabaseAdmin, data.eventId ?? null, userId, data.question, null);
    return { ok: true };
  });

/** The signed-in rider's own past assistant chats (empty when signed out). */
export const listMyAssistantChats = createServerFn({ method: "GET" }).handler(async () => {
  const { resolveOptionalUserId } = await import("@/lib/app-bot.server");
  const userId = await resolveOptionalUserId(getRequestHeader("authorization") ?? null);
  if (!userId) return [];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { groupIntoChats } = await import("@/lib/assistant-chat-history");
  const { data: threads } = await supabaseAdmin
    .from("admin_qa_threads")
    .select("id")
    .eq("rider_user_id", userId);
  const ids = (threads ?? []).map((t: { id: string }) => t.id);
  if (!ids.length) return [];
  const { data: rows } = await supabaseAdmin
    .from("admin_qa_messages")
    .select("body, is_bot, is_admin_msg, author_id, created_at")
    .in("thread_id", ids)
    .order("created_at", { ascending: false })
    .limit(600);
  return groupIntoChats(
    (rows ?? []).map((r: { body: string; is_bot: boolean; is_admin_msg: boolean; author_id: string | null; created_at: string }) => ({
      role: r.is_bot || r.is_admin_msg || r.author_id !== userId ? ("assistant" as const) : ("user" as const),
      content: r.body,
      at: r.created_at,
    })),
  );
});
