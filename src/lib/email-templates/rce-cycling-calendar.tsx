import * as React from 'react'

import { Link, Section, Text } from '@react-email/components'

import type { CalendarItem } from '../cycling-calendar'
import {
  GD,
  GD_EMAIL_ASSETS,
  GRAVDURO,
  GravDuroEntryBand,
  GravDuroIntro,
  GravDuroSection,
  GravDuroShell,
  gdBody,
  gdButton,
  gdStrong,
} from './gravduro-brand'
import type { TemplateEntry } from './registry'

const CAMPAIGN = 'rce_cycling_calendar_2027'
const tag = (url: string) => url + (url.includes('?') ? '&' : '?') + `utm_source=gravduro_email&utm_medium=email&utm_campaign=${CAMPAIGN}`

interface Props {
  firstName?: string | null
  year?: number
  /** Built at send time by buildCyclingCalendar: past events are already left out. */
  events?: CalendarItem[]
  unsubscribeUrl?: string | null
  /** Preview/testing only: render as if sent on this date. */
  now?: string | null
}

function EventRow({ e }: { e: CalendarItem }) {
  const website = e.websiteUrl && e.websiteUrl !== e.enterUrl ? e.websiteUrl : null
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: 'separate', marginBottom: '12px' }}>
      <tbody>
        <tr>
          <td
            className="gd-date"
            width="92"
            style={{
              width: '92px',
              verticalAlign: 'top',
              textAlign: 'center' as const,
              backgroundColor: e.current ? GD.amber : GD.panel2,
              borderRadius: '8px 0 0 8px',
              padding: '16px 6px',
            }}
          >
            <Text style={{ fontFamily: GD.stencil, fontSize: e.day.length > 5 ? '24px' : '30px', lineHeight: '1', fontWeight: 900, color: e.current ? GD.onGold : GD.amber, margin: '0' }}>{e.day}</Text>
            <Text style={{ fontFamily: GD.display, fontSize: '15px', fontWeight: 800, letterSpacing: '1.6px', textTransform: 'uppercase', color: e.current ? GD.onGold : GD.ink, margin: '6px 0 0' }}>{e.month}</Text>
          </td>
          <td style={{ verticalAlign: 'top', backgroundColor: GD.panel, borderRadius: '0 8px 8px 0', padding: '14px 18px 16px' }}>
            {e.current ? (
              <Text style={{ fontFamily: GD.display, fontSize: '12px', fontWeight: 800, letterSpacing: '1.6px', textTransform: 'uppercase', color: GD.amber, margin: '0 0 4px' }}>The one you signed up for</Text>
            ) : null}
            <Text style={{ fontFamily: GD.display, fontSize: '21px', lineHeight: '1.05', fontWeight: 800, letterSpacing: '0.3px', textTransform: 'uppercase', color: GD.ink, margin: '0 0 6px' }}>{e.name}</Text>
            <Text style={{ fontFamily: GD.body, fontSize: '14px', lineHeight: '1.5', color: GD.muted, margin: '0 0 10px' }}>
              {e.discipline}
              {e.datesTbc ? ` · ${e.dates}` : ''}
              {e.location ? ` · ${e.location}` : ''}
            </Text>
            <Text style={{ fontFamily: GD.display, fontSize: '14px', fontWeight: 800, letterSpacing: '1.2px', textTransform: 'uppercase', margin: '0' }}>
              {e.enterUrl ? (
                <Link href={tag(e.enterUrl)} target="_blank" style={{ color: GD.amber, textDecoration: 'none', whiteSpace: 'nowrap' }}>Enter &rarr;</Link>
              ) : null}
              {e.enterUrl && website ? <span style={{ color: GD.line }}>{'   /   '}</span> : null}
              {website ? (
                <Link href={tag(website)} target="_blank" style={{ color: GD.ink, textDecoration: 'underline', whiteSpace: 'nowrap' }}>Event website</Link>
              ) : null}
            </Text>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

const Email = ({ firstName, year = GRAVDURO.year, events = [], unsubscribeUrl, now }: Props) => {
  const at = now ? new Date(now) : new Date()
  const hasGravDuro = events.some((e) => e.current)
  return (
    <GravDuroShell
      preview={`Every Red Cherry Events cycling event still to come in ${year}, in one place.`}
      heroUrl={`${GD_EMAIL_ASSETS}/gd-calendar-hero.jpg`}
      heroAlt="Three gravel riders on a dirt track beside a dam in the Elgin valley"
      unsubscribeUrl={unsubscribeUrl}
      reason="You're getting this because you signed up for GravDuro news on gravduro.co.za."
      campaign={CAMPAIGN}
    >
      <GravDuroIntro label={`The ${year} calendar`} title={<>Plan your<br />year of riding.</>}>
        <Text style={gdBody}>
          {firstName ? `Hi ${firstName}, ` : ''}
          {hasGravDuro ? (
            <>GravDuro on <strong style={gdStrong}>30 May</strong> is one date to circle. </>
          ) : null}
          Here {events.length === 1 ? 'is the' : 'is every'} Red Cherry Events cycling event still to come in {year}, from stage races to weekend
          festivals, so you can build your year of riding around them.
        </Text>
      </GravDuroIntro>

      <GravDuroSection style={{ paddingTop: '20px' }}>
        {events.length ? (
          events.map((e) => <EventRow key={e.id} e={e} />)
        ) : (
          <Section style={{ backgroundColor: GD.panel, borderRadius: '8px', padding: '18px 20px' }}>
            <Text style={{ ...gdBody, margin: '0' }}>
              Our next season of cycling events is being finalised. We'll let you know as soon as the dates are set.
            </Text>
          </Section>
        )}
        <Section style={{ padding: '14px 0 0' }}>
          <Link href={GRAVDURO.calendar} target="_blank" style={gdButton}>See every event in the Rider Hub &rarr;</Link>
        </Section>
      </GravDuroSection>

      {hasGravDuro ? <GravDuroEntryBand now={at} campaign={CAMPAIGN} /> : null}
    </GravDuroShell>
  )
}

export const template = {
  component: Email,
  subject: (data: Record<string, unknown>) => `Your ${String(data.year ?? GRAVDURO.year)} cycling calendar from Red Cherry Events`,
  displayName: 'RCE cycling calendar (GravDuro sign-up follow-up)',
  previewData: {
    firstName: 'Shaun',
    year: 2027,
    unsubscribeUrl: 'https://riderapp.redcherryevents.co.za/api/public/event-interest-unsubscribe?id=00000000-0000-0000-0000-000000000000',
    events: [
      { id: 'a', name: 'M&G Investments PE PLETT', dates: '17–21 Feb', day: '17–21', month: 'Feb', discipline: 'Stage race', location: 'St Francis Links Golf Course, St Francis Bay, Eastern Cape', websiteUrl: 'https://peplett.co.za/', enterUrl: 'https://entries.redcherryevents.co.za/events/83566-mg-pe-plett-2027', datesTbc: false, current: false, start: '2027-02-17' },
      { id: 'b', name: 'GravDuro powered by Westvaal Somerset West Isuzu', dates: '30 May', day: '30', month: 'May', discipline: 'Gravel', location: 'Elgin Grabouw Country Club, Grabouw, Western Cape', websiteUrl: 'https://www.gravduro.co.za', enterUrl: 'https://entries.redcherryevents.co.za/events/84873', datesTbc: false, current: true, start: '2027-05-30' },
    ],
  },
} satisfies TemplateEntry
