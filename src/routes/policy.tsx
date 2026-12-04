import { ogImageMeta, appOgImageUrl, OG_SITE } from "@/lib/og";
import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { AI_CONSENT_TEXT } from "@/lib/ai-consent";

const TITLE = "Privacy Policy · Red Cherry Events Rider Hub";
const DESC = "How the Red Cherry Events Rider Hub collects, uses and protects rider information.";

export const Route = createFileRoute("/policy")({
  head: () => ({
    meta: [
      ...ogImageMeta(appOgImageUrl("Privacy policy", "How we look after your information"), "Privacy policy"),
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `${OG_SITE}/policy` },
    ],
    links: [{ rel: "canonical", href: `${OG_SITE}/policy` }],
  }),
  component: PolicyPage,
});

function PolicyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="4 December 2026"
      contact="team@redcherryevents.co.za"
      intro="This policy explains what information the Red Cherry Events Rider Hub collects when you use it, why we use it, and the choices you have."
    >
      <LegalSection title="Information we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Account details</strong>: your name and email address when you sign in, including when you sign in with Apple or Google.</li>
          <li><strong>Entry details</strong>: your event entries, category, start information and apparel sizes, synced from Entry Ninja where you entered.</li>
          <li><strong>ID number</strong>: used only to match and link your entries. We never store your ID number itself, only a one-way scrambled version that cannot be turned back into the number, plus a broad age group.</li>
          <li><strong>Medical and emergency details</strong>: information supplied with your entry or profile, used for event safety and emergency assistance.</li>
          <li><strong>Location</strong>: only after you tap Start tracking, or when you send an SOS during an event. See "Live location" below.</li>
          <li><strong>Device token</strong>: only if you allow push notifications. See "Push notifications" below.</li>
          <li><strong>Usage information</strong>: which pages and features are used, so we can improve the app. This does not include personal details.</li>
        </ul>
      </LegalSection>
      <LegalSection title="How we use it">
        <ul className="list-disc space-y-1 pl-5">
          <li>To show your events, schedules, routes, results and rewards.</li>
          <li>To send event emails and notifications you need for race day.</li>
          <li>For rider safety: so race control and medics can find you if you send an SOS or are being tracked.</li>
          <li>To produce anonymous event statistics, such as entry counts and age groups. These never include names, emails, phone numbers or ID numbers.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Sharing">
        <p>We do not sell your information. We share it only with services we use to run our events (such as Entry Ninja for entries and timing partners for results), or when the law requires it. Sponsor offers in the app link to sponsors, but we do not pass your details to them.</p>
      </LegalSection>
      <LegalSection title="Live location">
        <p>We collect your location only after you tap <strong>Start tracking</strong> at an event. In the Rider Hub app from the App Store or Google Play, tracking keeps running in the background while your phone is locked or in your pocket, so race control can still see you. On the website, tracking pauses when the screen locks.</p>
        <p>Your position is shared with race control and event medics for your safety. At events with spectator tracking, the public spectator map shows only your position, name and race number. Tracking stops when you finish or tap <strong>Stop</strong>.</p>
        <p>Tracking points are kept with the event record so we can review safety incidents and results. They are deleted when you delete your account, or sooner if you ask us.</p>
      </LegalSection>
      <LegalSection title="Push notifications">
        <p>If you allow notifications, we store a device token for your phone and send race-day alerts through Google Firebase Cloud Messaging and Apple Push Notification service. You can turn notifications off at any time in your phone settings.</p>
      </LegalSection>
      <LegalSection title="AI assistant">
        <p>{AI_CONSENT_TEXT}</p>
        <p>Using the assistant is optional. We ask before your first question, and nothing is sent to the AI service unless you choose Allow. If you choose Not now, you can still ask the Red Cherry team directly.</p>
      </LegalSection>
      <LegalSection title="Event chat">
        <p>Messages you post in an event chat can be seen by other entrants of that event. You can report a message or block another user, and we remove messages that break our rules.</p>
      </LegalSection>
      <LegalSection title="Live tracking and safety information">
        <p>When you start live tracking at an event with spectator tracking enabled, your latest position, name, race number and category may appear on its public spectator map. Stop tracking to stop sending new positions. Safety alert reasons, medical notes and emergency-contact details are not included in that public feed.</p>
        <p>Race-control staff can view locations and safety alerts for emergency assistance. Shared field links are short-lived and do not include medical notes or historical incident details. Medical entry notes and profile emergency contacts are restricted to the rider and authorised administrators.</p>
      </LegalSection>
      <LegalSection title="Your information rights">
        <p>Under South Africa's Protection of Personal Information Act (POPIA), you can request access to your information, correction of inaccurate details, or deletion where applicable. Contact <a href="mailto:team@redcherryevents.co.za">team@redcherryevents.co.za</a>. You can also raise a complaint with South Africa's Information Regulator.</p>
        <p>Account deletion removes your profile, personal tracking and safety records, and clears medical notes and emergency details linked to your account. Entries and results are retained as race records but are unlinked from your account.</p>
      </LegalSection>
      <LegalSection title="Google sign-in">
        <p>If you sign in with Google, we receive only your name, email address and profile picture, and use them only to create and identify your Rider Hub account.</p>
      </LegalSection>
      <LegalSection title="Sign in with Apple">
        <p>If you sign in with Apple, we receive your name and email address. Apple may give us a private relay address instead of your real email, and we use whichever address Apple shares to identify your account and send event emails.</p>
      </LegalSection>
      <LegalSection title="Service providers we use">
        <ul className="list-disc space-y-1 pl-5">
          <li>Lovable Cloud (built on Supabase): hosting and database.</li>
          <li>Google Firebase: push notifications.</li>
          <li>Apple and Google: sign-in.</li>
          <li>Our AI provider (Google Gemini): the optional assistant.</li>
          <li>Lovable: cookieless visitor counts for the website (no tracking across other sites).</li>
          <li>Entry Ninja: event entries.</li>
          <li>Everlytic: event and newsletter emails.</li>
          <li>WhatsApp: only if you message us there.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Children">
        <p>Entries for riders under 18 are made by a parent or guardian, who is responsible for the information supplied.</p>
      </LegalSection>
      <LegalSection title="Your choices">
        <p>You can turn off location sharing and notifications at any time, and you can ask us to see, correct or delete your information by emailing us.</p>
        <p>Riders can delete their account in the app at <strong>Profile → Delete my account</strong>. For any privacy question or request, email <a href="mailto:team@redcherryevents.co.za">team@redcherryevents.co.za</a>.</p>
      </LegalSection>
    </LegalPage>
  );
}
