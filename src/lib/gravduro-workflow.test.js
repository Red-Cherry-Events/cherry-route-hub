import { afterAll, expect, mock, test } from "bun:test";

const deliveries = [];
let sent = true;
mock.module("./email-templates/send-email", () => ({
  sendTemplateEmail: async (template, to, options) => {
    deliveries.push({ template, to, options });
    return sent ? { sent: true } : { sent: false, reason: "recipient_suppressed" };
  },
}));
const { cyclingCalendarLoader, workflowCyclingCalendarData, sendWorkflowEmail, processDueWorkflowEmails } = await import("./email-workflows.server");
afterAll(() => mock.restore());

const source = (overrides = {}) => ({
  id: "gd", name: "GravDuro 2027", discipline: "Gravel", event_type: "race",
  event_date: "2027-05-30T06:00:00Z", days: null, location: "Grabouw", lifecycle: "published",
  is_public: true, is_review_event: false, dates_tbc: false, website_url: "https://www.gravduro.co.za",
  entry_ninja_url: "https://entries.redcherryevents.co.za/events/84873", ...overrides,
});

test("calendar source is read only once across recipients in a queue run", async () => {
  let reads = 0;
  const query = { eq: () => query, order: () => ({ limit: async () => { reads++; return { data: [source()] }; } }) };
  const admin = { from: () => ({ select: () => query }) };
  const load = cyclingCalendarLoader(admin);
  const [first, second] = await Promise.all([load(), load()]);
  expect(first).toBe(second);
  expect(reads).toBe(1);
});

test("calendar uses campaign SAST year, falling back to current SAST year", async () => {
  const load = async () => [source()];
  const now = new Date("2026-12-31T22:30:00Z");
  const data = await workflowCyclingCalendarData({ id: "gd", event_date: "2026-12-31T22:00:00Z" }, load, now);
  expect(data.year).toBe(2027);
  expect(data.events.map(e => e.id)).toEqual(["gd"]);
  expect((await workflowCyclingCalendarData({ id: "gd", event_date: null }, load, now)).year).toBe(2027);
});

test("send-time calendar excludes started events and private or review events", async () => {
  const data = await workflowCyclingCalendarData({ id: "gd", event_date: source().event_date }, async () => [
    source(), source({ id: "today", event_date: "2027-03-12T06:00:00Z" }),
    source({ id: "private", is_public: false }), source({ id: "review", is_review_event: true }),
    source({ id: "unlisted", is_unlisted: true }),
  ], new Date("2027-03-12T05:00:00Z"));
  expect(data.events.map(e => e.id)).toEqual(["gd"]);
});

test("calendar sends approved template data, reply-to and key, and records delivery", async () => {
  const records = [];
  const admin = { from: () => ({ upsert: async (row, options) => { records.push({ row, options }); return {}; } }) };
  const options = { campaignId: "campaign", stepId: "step", event: source(), step: { template_name: "rce-cycling-calendar", subject: "Ignored", body: "Ignored" }, to: "rider@example.com", name: "First Last", unsubscribeUrl: "https://example.com/unsubscribe", loadCalendarEvents: async () => [source()] };
  expect(await sendWorkflowEmail(admin, options)).toBe("sent");
  expect(deliveries.at(-1)).toMatchObject({ template: "rce-cycling-calendar", to: "rider@example.com", options: { replyTo: "team@redcherryevents.co.za", idempotencyKey: "workflow-step-rce-cycling-calendar-rider@example.com", templateData: { firstName: "First", year: 2027, unsubscribeUrl: options.unsubscribeUrl } } });
  expect(records).toEqual([{ row: { step_id: "step", campaign_id: "campaign", event_id: "gd", email: options.to, status: "sent" }, options: { onConflict: "step_id,email" } }]);
  await sendWorkflowEmail(admin, { ...options, record: false });
  expect(records).toHaveLength(1);
  sent = false;
  try { expect(await sendWorkflowEmail(admin, options)).toBe("suppressed"); expect(records.at(-1).row.status).toBe("suppressed"); }
  finally { sent = true; }
});

test("processDueWorkflowEmails reuses one calendar event read for two recipients", async () => {
  let reads = 0;
  const nowYear = new Date().getUTCFullYear();
  const event = source({ event_date: `${nowYear + 1}-05-30T06:00:00Z` });
  const queries = {
    event_email_campaigns: [{ id: "campaign", event_id: "gd", status: "active", anchor: "entry", audience: "interest", events: event }],
    event_email_steps: [{ id: "step", position: 1, enabled: true, delay_hours: 0, template_name: "rce-cycling-calendar" }],
    event_interest_signups: [1, 2].map(n => ({ id: `i${n}`, email: `rider${n}@example.com`, name: "First Last", created_at: "2020-01-01T00:00:00Z" })),
    event_email_sends: [], events: [event],
  };
  const admin = { from: table => {
    const query = {
      select: () => { if (table === "events") reads++; return query; },
      eq: () => query, is: () => query, order: () => query, limit: () => query,
      delete: () => query, lt: () => query,
      range: async (from, to) => ({ data: (queries[table] ?? []).slice(from, to + 1), error: null }),
      insert: async () => ({}), upsert: async () => ({}),
      then: resolve => resolve({ data: queries[table] }),
    }; return query;
  } };
  const result = await processDueWorkflowEmails(admin, { ignoreWindow: true });
  expect(result.sent).toBe(2);
  expect(result.failed).toBe(0);
  expect(reads).toBe(1);
  expect(deliveries.at(-1).options.templateData.unsubscribeUrl).toBe("https://riderapp.redcherryevents.co.za/api/public/event-interest-unsubscribe?id=i2");
});
