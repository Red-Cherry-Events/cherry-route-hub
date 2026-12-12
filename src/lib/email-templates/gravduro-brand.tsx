import * as React from 'react'

import {
  Body,
  Column,
  Container,
  Font,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from '@react-email/components'

/**
 * GravDuro email brand, from the GravDuro design system: Night first (#121110),
 * pebble gold for buttons and big numbers, Big Shoulders Stencil for headlines,
 * Big Shoulders for labels and buttons, Inter for reading. Email-only module,
 * shared by the GravDuro sign-up confirmation and the RCE cycling calendar.
 * Images are hosted on gravduro.co.za/email/ (sponsor tiles have a white
 * background baked in so dark-mode inversion can never hide a logo).
 */
export const GD = {
  night: '#121110',
  panel: '#1d1b18',
  panel2: '#2a2723',
  line: '#3a3631',
  ink: '#f6f3ec',
  muted: '#aba497',
  amber: '#f3c01d',
  orange: '#f0a228',
  yellow: '#f3df11',
  onGold: '#16140f',
  day: '#f7f4ec',
  dayInk: '#16140f',
  dayMuted: '#5c5649',
  dayLine: '#d6cfc0',
  brandTextDay: '#8a5200',
  stencil: "'Big Shoulders Stencil', 'Big Shoulders', 'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif",
  display: "'Big Shoulders', 'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif",
  body: "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
}

const SITE = 'https://www.gravduro.co.za'
export const GD_EMAIL_ASSETS = `${SITE}/email`
const utm = (campaign: string) => `utm_source=gravduro_email&utm_medium=email&utm_campaign=${campaign}`

/** Event facts used in the emails. Keep in step with EVENT in the gravduro website's build.mjs. */
export const GRAVDURO = {
  fullName: 'GravDuro powered by Westvaal Somerset West Isuzu',
  year: 2027,
  dateLong: 'Sunday 30 May 2027',
  venue: 'Elgin Grabouw Country Club',
  town: 'Grabouw',
  site: SITE,
  enter: 'https://entries.redcherryevents.co.za/events/84873',
  hub: 'https://riderhub.redcherryevents.co.za/my-events/5059113f-6eda-4232-8909-f1f027448846',
  ask: 'https://riderhub.redcherryevents.co.za/ask/5059113f-6eda-4232-8909-f1f027448846',
  calendar: 'https://riderhub.redcherryevents.co.za/events',
  six: { km: 87, stages: 6, ascent: '1 954' },
  four: { km: 62, stages: 4 },
  kop: { len: '6.5', climb: 640, summit: '1 167' },
  /** Entry prices; `until` is the last day (SAST) the price applies. */
  tiers: [
    { name: 'Early bird', price: 'R1,150', until: '2027-02-26', untilLabel: '26 Feb 2027' },
    { name: 'Tier 2', price: 'R1,250', until: '2027-05-07', untilLabel: '7 May 2027' },
    { name: 'Tier 3', price: 'R1,350', until: '2027-05-19', untilLabel: '19 May 2027' },
    { name: 'Tier 4', price: 'R1,450', until: '2027-05-21', untilLabel: '21 May 2027' },
    { name: 'Late entries', price: 'R1,600', until: '2027-05-30', untilLabel: 'race day' },
  ],
  includes: [
    '4 or 6 timed stages',
    'A fully marked route',
    'GPS route files, sent in race week',
    'Houw Hoek pie at the finish',
    'Wildwood organic yerba maté',
    'Full medical support',
    'Cycle Lab on-route support',
    'Exclusive access to Paul Cluver, Oak Valley and Hans se Kop',
    'MyCycleLife R150 voucher',
    'Water points on the route',
  ],
  social: {
    instagram: 'https://www.instagram.com/grav_duro/',
    facebook: 'https://www.facebook.com/Gravduro',
    youtube: 'https://www.youtube.com/@redcherryevents4882',
  },
  contact: { email: 'Team@redcherryevents.co.za', whatsapp: '+27 82 891 0683', wa: 'https://wa.me/message/7L2FBLQMHM2PH1' },
  titleSponsor: {
    name: 'Westvaal Somerset West Isuzu',
    url: `https://www.westvaal.co.za/somerset-west/?${utm('gravduro_2027')}`,
    logo: `${SITE}/email/sponsors/westvaal-isuzu-colour.png`,
  },
  /** Same partners, order and links as the website's Partners grid. */
  partners: [
    ['paul-cluver', 'Paul Cluver Family Wines', 'https://cluver.com/'],
    ['oak-valley', 'Oak Valley Estate', 'https://www.oakvalley.co.za/'],
    ['best-bikes', 'Best Bikes', 'https://www.bestbikes.co.za/'],
    ['scott', 'Scott Sports', 'https://www.scott-sports.com/za/en/products/bike'],
    ['cycle-lab', 'Cycle Lab', 'https://www.cyclelab.com/'],
    ['rudy-project', 'Rudy Project', 'https://rudyproject.com/'],
    ['green-motion', 'Green Motion car and van rental', 'https://greenmotion.com/south-africa'],
    ['penpower', 'Peninsula Power Products', ''],
    ['wildwood', 'Wildwood', 'https://findwildwood.co.za/'],
    ['houw-hoek', 'Houw Hoek Farm Stall', 'https://www.facebook.com/houwhoekfarmstall/'],
    ['trails-end', "Trail's End Bike Hotel", 'https://trailsend.bike/'],
    ['action-retail', 'Action Retail', 'https://actionretail.co.za/'],
    ['kazin', 'Kazin Sales & Rentals', 'https://kazin.co.za/'],
    ['aluserve', 'Aluserve', 'https://www.aluserve.co.za/'],
    ['red-cherry-events', 'Red Cherry Events', 'https://www.redcherryevents.co.za/'],
  ] as const,
}

/** Adds email UTM tags to a partner link (Facebook pages are left as they are). */
export function partnerHref(url: string, campaign: string) {
  if (!url || /facebook\.com/.test(url)) return url
  return url + (url.includes('?') ? '&' : '?') + utm(campaign)
}

/** SAST calendar date (YYYY-MM-DD) for a moment. */
export function sastDate(now: Date) {
  return new Date(now.getTime() + 2 * 3600_000).toISOString().slice(0, 10)
}

/** The entry price that applies today, and the one after it. Null once entries have closed. */
export function currentTier(now: Date = new Date()) {
  const today = sastDate(now)
  const i = GRAVDURO.tiers.findIndex((t) => today <= t.until)
  if (i < 0) return null
  return { tier: GRAVDURO.tiers[i]!, next: GRAVDURO.tiers[i + 1] ?? null }
}

// ---------- shared styles ----------
export const gdLabel = {
  fontFamily: GD.display,
  fontSize: '14px',
  fontWeight: 800 as const,
  letterSpacing: '1.6px',
  textTransform: 'uppercase' as const,
  color: GD.amber,
  margin: '0 0 10px',
  lineHeight: '1.2',
}

export const gdH1 = {
  fontFamily: GD.stencil,
  fontSize: '54px',
  lineHeight: '0.9',
  fontWeight: 900 as const,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.3px',
  color: GD.ink,
  margin: '0',
}

export const gdH2 = {
  fontFamily: GD.display,
  fontSize: '30px',
  lineHeight: '1',
  fontWeight: 800 as const,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.3px',
  color: GD.ink,
  margin: '0 0 12px',
}

export const gdBody = {
  fontFamily: GD.body,
  fontSize: '16px',
  lineHeight: '1.6',
  color: GD.muted,
  margin: '0 0 14px',
}

export const gdStrong = { color: GD.ink, fontWeight: 600 as const }

export const gdButton = {
  display: 'inline-block',
  backgroundColor: GD.amber,
  color: GD.onGold,
  fontFamily: GD.display,
  fontSize: '17px',
  fontWeight: 800 as const,
  letterSpacing: '1.4px',
  textTransform: 'uppercase' as const,
  textDecoration: 'none',
  padding: '16px 26px',
  borderRadius: '8px',
  lineHeight: '1',
}

export const gdInkButton = { ...gdButton, backgroundColor: GD.onGold, color: GD.ink }

export const gdTextLink = {
  fontFamily: GD.display,
  fontSize: '15px',
  fontWeight: 800 as const,
  letterSpacing: '1.2px',
  textTransform: 'uppercase' as const,
  color: GD.amber,
  textDecoration: 'underline',
}

const fontBase = `${SITE}/fonts`

// ---------- building blocks ----------
export function GravDuroShell({
  preview,
  heroUrl,
  heroAlt,
  unsubscribeUrl,
  reason,
  campaign,
  children,
}: {
  preview: string
  heroUrl: string
  heroAlt: string
  unsubscribeUrl?: string | null
  /** Why the reader is getting this email (shown in the footer). */
  reason: string
  /** utm_campaign for links. */
  campaign: string
  children: React.ReactNode
}) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="dark light" />
        <meta name="supported-color-schemes" content="dark light" />
        <Font fontFamily="Big Shoulders Stencil" fallbackFontFamily="Arial" webFont={{ url: `${fontBase}/BigShouldersStencil-Black.woff2`, format: 'woff2' }} fontWeight={900} fontStyle="normal" />
        <Font fontFamily="Big Shoulders" fallbackFontFamily="Arial" webFont={{ url: `${fontBase}/BigShoulders-ExtraBold.woff2`, format: 'woff2' }} fontWeight={800} fontStyle="normal" />
        <Font fontFamily="Inter" fallbackFontFamily="Arial" webFont={{ url: `${fontBase}/Inter-Regular.woff2`, format: 'woff2' }} fontWeight={400} fontStyle="normal" />
        <Font fontFamily="Inter" fallbackFontFamily="Arial" webFont={{ url: `${fontBase}/Inter-SemiBold.woff2`, format: 'woff2' }} fontWeight={600} fontStyle="normal" />
        <style>{`
          @media only screen and (max-width:620px){
            .gd-pad{padding-left:22px!important;padding-right:22px!important}
            .gd-h1{font-size:44px!important}
            .gd-stat{font-size:34px!important}
            .gd-date{width:78px!important}
          }
        `}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: '0', padding: '0', backgroundColor: GD.night }}>
        <Container style={{ width: '100%', maxWidth: '600px', margin: '0 auto', backgroundColor: GD.night }}>
          <Section style={{ padding: '26px 28px 22px', textAlign: 'center' as const }}>
            <Link href={`${SITE}/?${utm(campaign)}`} target="_blank">
              <Img src={`${GD_EMAIL_ASSETS}/gd-lockup-white.png`} width="320" alt={GRAVDURO.fullName} style={{ display: 'block', margin: '0 auto', width: '320px', maxWidth: '100%', height: 'auto' }} />
            </Link>
          </Section>
          <Img src={heroUrl} width="600" alt={heroAlt} style={{ display: 'block', width: '100%', height: 'auto' }} />
          {children}
          <GravDuroSponsors campaign={campaign} />
          <GravDuroFooter unsubscribeUrl={unsubscribeUrl} reason={reason} campaign={campaign} />
        </Container>
      </Body>
    </Html>
  )
}

/** Gold rule + label + stencil headline that opens the email. */
export function GravDuroIntro({ label, title, children }: { label: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Section className="gd-pad" style={{ padding: '34px 36px 8px', borderTop: `4px solid ${GD.amber}` }}>
      <Text style={gdLabel}>{label}</Text>
      <Text className="gd-h1" style={gdH1}>{title}</Text>
      <Section style={{ paddingTop: '18px' }}>{children}</Section>
    </Section>
  )
}

export function GravDuroSection({ label, title, children, style }: { label?: string; title?: string; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <Section className="gd-pad" style={{ padding: '30px 36px 6px', ...style }}>
      {label ? <Text style={gdLabel}>{label}</Text> : null}
      {title ? <Text style={gdH2}>{title}</Text> : null}
      {children}
    </Section>
  )
}

/** Big gold numbers with small labels, two per row so it holds up on phones. */
export function GravDuroStats({ items }: { items: [string, string][] }) {
  const rows: [string, string][][] = []
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2))
  return (
    <Section className="gd-pad" style={{ padding: '22px 36px 8px' }}>
      {rows.map((row, r) => (
        <Row key={r}>
          {row.map(([n, l], c) => (
            <Column key={c} style={{ width: '50%', verticalAlign: 'top', padding: '16px 0 16px', borderTop: `1px solid ${GD.line}`, paddingLeft: c ? '18px' : '0', borderLeft: c ? `1px solid ${GD.line}` : 'none' }}>
              <Text className="gd-stat" style={{ fontFamily: GD.stencil, fontSize: '40px', lineHeight: '0.95', fontWeight: 900, color: GD.amber, margin: '0', textTransform: 'uppercase' }}>{n}</Text>
              <Text style={{ fontFamily: GD.display, fontSize: '14px', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', color: GD.muted, margin: '6px 0 0' }}>{l}</Text>
            </Column>
          ))}
        </Row>
      ))}
    </Section>
  )
}

/** The current entry price on the gold gradient (reserved for big moments), with the enter button. */
export function GravDuroEntryBand({ now, campaign }: { now?: Date; campaign: string }) {
  const t = currentTier(now ?? new Date())
  if (!t) return null
  const isEarly = t.tier.name === 'Early bird'
  return (
    <Section className="gd-pad" style={{ padding: '30px 36px 6px' }}>
      <Section style={{ backgroundColor: GD.amber, backgroundImage: `linear-gradient(45deg, ${GD.orange}, ${GD.amber} 52%, ${GD.yellow})`, borderRadius: '10px', padding: '26px 26px 28px' }}>
        <Text style={{ ...gdLabel, color: GD.onGold, margin: '0 0 6px' }}>{isEarly ? 'Early bird entries' : 'Entries are open'}</Text>
        <Text style={{ fontFamily: GD.stencil, fontSize: '52px', lineHeight: '0.9', fontWeight: 900, color: GD.onGold, margin: '0', textTransform: 'uppercase' }}>{t.tier.price}</Text>
        <Text style={{ fontFamily: GD.body, fontSize: '15px', lineHeight: '1.5', color: GD.onGold, margin: '10px 0 18px' }}>
          {t.tier.untilLabel === 'race day' ? 'Late entries, up to race day.' : `Until ${t.tier.untilLabel}.`}
          {t.next ? ` Then ${t.next.price}.` : ''} Places are capped at 450 riders.
        </Text>
        <Link href={`${GRAVDURO.enter}?${utm(campaign)}`} target="_blank" style={gdInkButton}>Enter GravDuro {GRAVDURO.year} &rarr;</Link>
      </Section>
    </Section>
  )
}

/** Title partner, then every GravDuro partner, on a light panel (logos are dark ink). */
export function GravDuroSponsors({ campaign }: { campaign: string }) {
  const p = GRAVDURO.partners
  const rows: (typeof p[number])[][] = []
  for (let i = 0; i < p.length; i += 3) rows.push(p.slice(i, i + 3) as any)
  return (
    <Section style={{ marginTop: '36px', backgroundColor: '#ffffff' }}>
      <Section className="gd-pad" style={{ padding: '26px 36px 8px', textAlign: 'center' as const }}>
        <Text style={{ fontFamily: GD.display, fontSize: '13px', fontWeight: 800, letterSpacing: '1.8px', textTransform: 'uppercase', color: GD.brandTextDay, margin: '0 0 4px' }}>Title partner</Text>
        <Text style={{ fontFamily: GD.display, fontSize: '19px', fontWeight: 800, letterSpacing: '0.4px', textTransform: 'uppercase', color: GD.dayInk, margin: '0' }}>{GRAVDURO.fullName}</Text>
        <Link href={GRAVDURO.titleSponsor.url} target="_blank">
          <Img src={GRAVDURO.titleSponsor.logo} width="180" alt="Westvaal Motor Group Isuzu" style={{ display: 'block', margin: '6px auto 0', width: '180px', height: 'auto' }} />
        </Link>
      </Section>
      <Section className="gd-pad" style={{ padding: '6px 36px 26px' }}>
        <Text style={{ fontFamily: GD.display, fontSize: '13px', fontWeight: 800, letterSpacing: '1.8px', textTransform: 'uppercase', color: GD.brandTextDay, margin: '0 0 10px', textAlign: 'center' as const }}>Our partners</Text>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: 'collapse', borderTop: `1px solid ${GD.dayLine}`, borderLeft: `1px solid ${GD.dayLine}` }}>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map(([slug, name, url]) => {
                  const img = <Img src={`${GD_EMAIL_ASSETS}/sponsors/${slug}.png`} width="150" alt={name} style={{ display: 'block', margin: '0 auto', width: '100%', maxWidth: '150px', height: 'auto' }} />
                  return (
                    <td key={slug} width="33%" style={{ width: '33.33%', padding: '6px 8px', backgroundColor: '#ffffff', borderRight: `1px solid ${GD.dayLine}`, borderBottom: `1px solid ${GD.dayLine}`, textAlign: 'center' as const, verticalAlign: 'middle' }}>
                      {url ? <Link href={partnerHref(url, campaign)} target="_blank">{img}</Link> : img}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </Section>
  )
}

export function GravDuroFooter({ unsubscribeUrl, reason, campaign }: { unsubscribeUrl?: string | null; reason: string; campaign: string }) {
  const small = { fontFamily: GD.body, fontSize: '13px', lineHeight: '1.6', color: GD.muted, margin: '0 0 10px' }
  const link = { color: GD.ink, textDecoration: 'underline' }
  return (
    <Section className="gd-pad" style={{ padding: '28px 36px 36px', backgroundColor: GD.night }}>
      <Text style={{ ...small, fontFamily: GD.display, fontSize: '15px', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', color: GD.ink }}>
        <Link href={GRAVDURO.social.instagram} target="_blank" style={{ color: GD.amber, textDecoration: 'none' }}>Instagram</Link>
        <span style={{ color: GD.line }}>{'  /  '}</span>
        <Link href={GRAVDURO.social.facebook} target="_blank" style={{ color: GD.amber, textDecoration: 'none' }}>Facebook</Link>
        <span style={{ color: GD.line }}>{'  /  '}</span>
        <Link href={GRAVDURO.social.youtube} target="_blank" style={{ color: GD.amber, textDecoration: 'none' }}>YouTube</Link>
        <span style={{ color: GD.line }}>{'  /  '}</span>
        <Link href={`${GRAVDURO.site}/?${utm(campaign)}`} target="_blank" style={{ color: GD.amber, textDecoration: 'none' }}>gravduro.co.za</Link>
      </Text>
      <Text style={small}>
        Questions? Email <Link href={`mailto:${GRAVDURO.contact.email}`} style={link}>{GRAVDURO.contact.email}</Link> or WhatsApp us on <Link href={GRAVDURO.contact.wa} target="_blank" style={link}>{GRAVDURO.contact.whatsapp}</Link>.
      </Text>
      <Text style={small}>
        {reason} GravDuro is run by Red Cherry Events, Unit 131, Cape Quarter Lifestyle Village, 27 Somerset Rd, De Waterkant, Cape Town.
      </Text>
      {unsubscribeUrl ? (
        <Text style={{ ...small, margin: '0' }}>
          <Link href={unsubscribeUrl} style={link}>Unsubscribe from GravDuro emails</Link>
        </Text>
      ) : null}
    </Section>
  )
}
