# Private Jonkershoek route for Michelle and Zoe (13 Dec)
- [x] Store one unlisted, non-race event and the supplied GPX with three route markers
- [x] Add a noindex route-only share page with WhatsApp preview and first-visit app prompt
- [x] Add opt-in on-device follow mode, route guidance, private sharing and emergency calls
- [x] Exclude unlisted events from discovery, calendars, APIs, bots, notifications and race control
- [x] Test privacy, map loading, location permission timing, phone/desktop layouts and publish; live route and JPEG preview confirmed

# Rider data security (30 Oct)
- [x] Fix exposed scheduled tasks and preserve authorized schedules
- [x] Protect GPS, SOS, private rider records and shared crew access
- [x] Fix account, export, training, click tracking and actionable findings
- [x] Verify denied public hooks, signed-in crew/race control, 72 tests and quick rescan
- [ ] Confirm sharing on a real device, browser clipboard readback was unavailable
- [x] Request publication of verified security fixes
- [x] Review deep scan of the pre-change snapshot and address new findings

# Roadmap

## Woodridge December field layout (4 Dec)
- [x] Confirm 128 tents as five 22-tent pods plus one 18-tent pod, with two teacher tents per pod
- [x] Replace the Rushmere Field build layout with the measured pods and facilities from Shaun's sketch
- [x] Verify exact quantities, dimensions, pod assignments and signed-in map rendering without changing other events

## ICE 2027 interest sign-up (30 Nov)
- [x] Allow published and archived events to collect next-edition interest, while rejecting drafts and review events
- [x] Update only the requested ICE embed, full-page and confirmation-email wording for 2027
- [x] Add archived/draft regression tests, verify the requested copy and review the diff without publishing or sending email

## ICE live stream and sponsor analytics (29 Nov)
- [x] Measure stream player views, actual YouTube starts and engaged watch time
- [x] Measure every ICE sponsor logo impression and outbound click without personal data
- [x] Add an admin-only ICE stream and sponsor engagement report with per-sponsor CTR
- [x] Register and validate the five built-in analytics events
- [x] Verify signed-in phone and desktop instrumentation, fullscreen retention and report access; exact temporary totals removed after testing
- [x] Request publication of the verified analytics changes

## ICE live video rotation (29 Nov)
- [x] Remove the separate fullscreen toolbar and add portrait-locked phone landscape viewing while retaining the iframe
- [x] Verify signed-in phone and desktop fullscreen, rotation and return, with no runtime errors
- [x] Audit rule: live video must allow landscape viewing without an extra toolbar bar. Event Info uses the shared player; spectator/event venue iframes are maps, not videos; no other embedded video players or related background/database paths found. Native portrait-only settings left unchanged.
- [ ] Confirm actual playback on an iPhone, browser checks verified layout and iframe retention but subsequent YouTube playback controls were unavailable
- [ ] Publish verified player changes

## Project monitoring fixes (28 Nov)
- [x] Prevent denied browser storage from crashing visitors without editing managed auth files
- [x] Preserve the YouTube iframe across phone fullscreen transitions
- [x] Separate admin partner sends from restricted test emails, verify without sending mail
- [x] Run 31 regressions and signed-in browser checks, resolve all three findings; publication requested

## Sabrina Love shared-email family entries (20 Nov)
- [x] Keep separate people on one email in imports, restore Denise Brooke's four entries and verify all names/distances in the signed-in event list on phone and desktop; publication requested.

## Website-backed upcoming mailers (Shaun, 17 Nov)
- [x] Check Otto1890 Weekend Warrior, JBFE Sea to Sea and TDA Nyati website times and entry-opening details; Lourensford website still shows 2026 programme, North dates remain unannounced
- [x] Connect Nyati website, include Sea to Sea/Nyati riding starts, support website am/pm times, verify four dated events at both widths/themes; seven tests passed, no emails sent

## GravDuro times and rider offers (Shaun, 17 Nov)
- [x] Send corrected times and offers only to riders whose welcome email showed TBC, verify future welcome emails (one affected rider, accepted; three tests passed)
- [x] Verify website times, welcome mailer schedule and Westvaal Isuzu footer logo
- [x] Include existing Cycle Lab, Green Motion and Rudy Project offers in app and mailers
- [x] Test previews and request publication without sending rider emails

## Otto1890 Weekend Warrior on SuperSport mailer (Shaun, 16 Nov)
- [x] Host the SuperSport hero permanently as JPG, verified 200
- [x] Build the mailer from the shared Otto1890 email module, solid PNG/JPG images only
- [x] Create Everlytic draft 926722 with no audience attached, one test sent to Shaun only
- [x] Count proposed audience: 1,619 unique subscribed contacts across 13 lists, campaign 923637 untouched
- [x] Swap hero to drone shot, attach 13 approved lists, preheader set, scheduled Tue 17 Nov 09:00 SAST (main subject only, no A/B)

## JBFE Sea to Sea website enquiries (Shaun, 15 Nov)
- [x] Add validated public enquiry endpoint, stored admin rows and action-triggered emails
- [x] Verify Everlytic enquiry/master lists and consent-only North interest recording, no schema change
- [x] Test TDA regressions, endpoint flows, admin readback and both email sends (31 tests)
- [x] Request publication after fresh security check
- [x] Confirm production CORS for Sea to Sea enquiries, 204 with exact allowed origin

## Tour de Addo newsletter (Shaun, 15 Nov)
- [x] Port the approved ZIP generator exactly and verify all four supplied HTML fixtures
- [x] Verify single-recipient automatic Everlytic delivery to Shaun, then enable only on acceptance (926591, one recipient, step 2 due 22 Nov)
- [x] Verify 37 tests, all four signed-in previews, live images, single recipient delivery and private hourly schedule
- [x] Request publication of approved templates and verified delivery result
- [x] Approved rebuilt tests 926580 to 926583 supplied and accepted previously
- [x] Transactional API denied 401 / 10001; verified fresh private one-contact campaigns instead
- [x] Build stored browser sign-ups, consent/deduplication and opt-out-preserving Everlytic sync
- [x] Build four reviewable marketing emails with live count rules, initially OFF
- [x] Add Comms previews, signed-in admin tests and subscriber progress
- [x] Verify local endpoint, admin flow, re-consent and 22 rules tests; request publication without subscriber sends
- [x] Connect verified one-recipient Everlytic marketing delivery and enable the usable switch
- [x] Confirm deployment, production CORS for all three origins and live bad-email response
- [x] Use permanently hosted approved photography, JPG and PNG verified 200

## Grabouw bot correction (Shaun, 14 Nov)
- [x] Save the confirmed Otto1890 Weekend Warrior Grabouw / Oak Valley dates, 2–4 April 2027
- [x] Make the answer available across events and email Quinn the confirmed dates using the existing app-email sender

## KCA match campaign (Shaun, 13 Nov)
- [x] KCA match campaign approved — matches every entry & donation, R1m goal (Shaun, 13 Nov)
- [x] Upgrade all four event and spectator cards, listings and email wording
- [x] Add one shared admin-editable raised total, goal and updated date, with no placeholder total
- [x] Run campaign tests and verify public/mobile pages

## JBFE Sea to Sea 2027 event pages (Shaun, 13 Nov)
- [x] Add public South 2027 with clean slug, Entry Ninja 84861, packages, hotels, itinerary and daily distances
- [x] Add public North 2027 placeholder with clean slug, dates marked TBC and interest sign-up
- [x] Support slug event URLs, verify signed-out pages/sign-up, run tests and request publication

## Project monitoring fixes (1 Nov)
- [x] Verify all five findings against current code and live schedule configuration; cron finding stale, all 13 active HTTP jobs use the private key
- [x] Correct day-specific finish counts, manual tracking stop, renewed signup consent and locked-screen SOS failures
- [x] Run 39 regression tests and verify failed SOS/retry and persisted Stop signed in on desktop and phone-sized screens
- [x] Resolve all five findings
- [ ] Publish verified changes

## ICE venue correction (30 Oct)
- [x] Replace rider venue and parking directions with Shaun's fixed pin
- [x] Keep Sun International as pro accommodation only; verify venue stays fixed
- [x] Check app links signed in as Shaun and venue tests
- [ ] Publish venue corrections

## Apple and Google rider sign-up (30 Oct)
- [x] Enable both managed providers and show both on web and native auth
- [x] Preserve rider profiles, entry linking and email sign-in
- [x] Add Apple disconnect after account deletion
- [x] Verify sign-in, recovery and Apple disconnect screens; eight regression tests passed
- [ ] Verify provider consent on a real native device, requires TestFlight device

## ICE website near-top sign-up (30 Oct)
- [x] Add first-name/email opt-in to supplied WordPress page, preserving the design
- [x] Secure public opt-in flow, store consent and sync Motorbikes list without exposing the shared key
- [x] Verify immediate confirmation and race-week audience/schedule in Everlytic (924873, list 146523), old Hub campaign paused
- [x] Test form and deliver updated website code
- [ ] Install supplied HTML on WordPress, requires Shaun's website editor

## Native sign-in and self-account deletion
- [x] Native email sign-in/sign-up retained; Apple and Google now offered too
- [x] Authenticated deletion and race-record retention with sensitive-data cleanup
- [x] Profile danger action, DELETE confirmation and privacy policy
- [x] Tests and signed-in verification with disposable accounts; entries/results retained, personal GPS/SOS/favourites removed

## ICE 2026 event-interest sign-ups + race-week campaign (Shaun, 28 Oct)
- [x] Migration: event_interest_signups table, campaign audience column, step send_at/theme, events.everlytic_interest_list_id
- [x] POST /api/public/event-interest (X-Event-Interest-Key secret, honeypot, rate limit, upsert, optional Everlytic sync, no emails)
- [x] Unsubscribe endpoint + unsubscribe link in interest emails
- [x] Workflow audiences: entrants / interest / both, deduped; send_at scheduling; hourly hook unchanged
- [x] Admin: audience selector, interest sign-ups list with count + CSV export
- [x] ICE-styled event-update brand (black/red/navy, condensed uppercase)
- [x] Draft ICE 2026 race week campaign (24 Nov 2026 09:00 SAST, status draft, never sends until Shaun switches on)
- [x] Tests + build check
- [ ] Publish

## Open / waiting
- [x] EVENT_INTEREST_KEY configured and live sign-up verified
- [x] ICE parking confirmed and race-week campaign scheduled in Everlytic for 24 Nov at 09:00 SAST
- [x] ICE sign-ups sync to Motorbikes and dedicated ICE race-week list
- BaseCamp import of GPS pack unverified; single-route app downloads still have old internal names (awaiting Shaun)
- Everlytic campaign 923637 armed for 1 Dec 2026 09:00 SAST — never resend; replace only
- Michelle Bester password reset pending her retry

## Crew always land on the crew centre (Shaun, 30 Oct)
- [x] crewLandingTarget: crew/admin open the app on /crew even when already signed in
- [x] Crew bar "Rider app" opts out for that browser session; rider home helmet button returns to crew
- [x] Tests (82 pass) + live flow check + build OK
- [x] Published

## Track riders: Just past + Coming up with type icons (Shaun, 30 Oct)
- [x] "Just past" bar listing every finished event this year, most recent first
- [x] "Coming up" bar listing live and future events, soonest first
- [x] Round event-type icon on the right of every row and card
- [x] 7 new tests (89 pass), phone overflow fixed, phone + desktop checks, build OK
- [ ] Publish

## KCA link on Sabrina Love events (Shaun, 30 Oct)
- [x] KCA_URL = https://www.keepachildalive.org in src/lib/sabrina-love.ts, used by the in-app KCA card and the Sabrina Love email band
- [x] Checked stored event copy for old keep.org links: none
- [x] 3 new tests (99 pass), build OK
- [ ] Publish

- [x] GravDuro website newsletter sign-up endpoint + Everlytic list 147011
- [ ] WhatsApp auto-reply (TimelinesAI): built; waiting on TIMELINES_API_TOKEN and webhook registration

## GravDuro sign-up emails and chat (12 Dec)
- [x] Copy five approved files exactly and register both templates
- [x] Connect branded welcome and send-time calendar workflow, editor and preview
- [x] Add GravDuro chat/sign-in theme without changing PE PLETT
- [x] Verify tests, build signal, migration and browser flows; no campaign rows

# App-wide dropped-data check (20 Dec)
- [x] Fix the blank Traffic bar graph on phones and add a failure message to Analytics
- [x] Stop the 90-day analytics reports timing out
- [x] Repair rider chat and chat reports loading (broken name lookup)
- [x] Make every list, count, email audience and export read past the 1,000-row cap
- [x] Fix the notification check that errors on iPhone browsers
- [x] Test signed in on phone and desktop, run the test suite, publish
- [ ] WhatsApp "Everyone" broadcast shows a reach count but sends to nobody: waiting on Shaun's decision
- [ ] Live map fix confirmed against 17 Oct data (15 riders instead of 11), not yet seen with riders live
