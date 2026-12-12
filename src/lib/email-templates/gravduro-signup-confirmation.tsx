import * as React from 'react'

import { Img, Link, Section, Text } from '@react-email/components'

import {
  GD,
  GD_EMAIL_ASSETS,
  GRAVDURO,
  GravDuroEntryBand,
  GravDuroIntro,
  GravDuroSection,
  GravDuroShell,
  GravDuroStats,
  gdBody,
  gdButton,
  gdStrong,
  gdTextLink,
} from './gravduro-brand'
import type { TemplateEntry } from './registry'

const CAMPAIGN = 'gravduro_2027_signup'

interface Props {
  firstName?: string | null
  /** One-click unsubscribe for this website sign-up. */
  unsubscribeUrl?: string | null
  /** Preview/testing only: render as if sent on this date. */
  now?: string | null
}

const Email = ({ firstName, unsubscribeUrl, now }: Props) => {
  const at = now ? new Date(now) : new Date()
  return (
    <GravDuroShell
      preview="GravDuro 2027 is on Sunday 30 May in Grabouw. Six timed stages, one loop, and the Kop at the end."
      heroUrl={`${GD_EMAIL_ASSETS}/gd-hero-kop.jpg`}
      heroAlt="A rider climbing the gravel road towards Hans se Kop through the fynbos"
      unsubscribeUrl={unsubscribeUrl}
      reason="You're getting this because you signed up for GravDuro news on gravduro.co.za."
      campaign={CAMPAIGN}
    >
      <GravDuroIntro label="You're on the list" title={<>The Kop<br />is calling.</>}>
        <Text style={gdBody}>
          {firstName ? `Hi ${firstName}, thanks` : 'Thanks'} for signing up. <strong style={gdStrong}>{GRAVDURO.fullName}</strong> is back on{' '}
          <strong style={gdStrong}>{GRAVDURO.dateLong}</strong> at {GRAVDURO.venue}, {GRAVDURO.town}. Here's what you're training for.
        </Text>
      </GravDuroIntro>

      <GravDuroStats
        items={[
          ['30 May', 'Sunday, 2027'],
          [`${GRAVDURO.six.km} km`, 'One loop from Grabouw'],
          [`${GRAVDURO.six.stages} stages`, 'Timed, or 4 if you prefer'],
          [`${GRAVDURO.six.ascent} m`, 'Of climbing'],
        ]}
      />

      <GravDuroSection label="The format" title="Race the stages. Ride the rest.">
        <Text style={gdBody}>
          GravDuro is gravel meets enduro. Only the timed stages count. The liaison sections between them are untimed and social, so you can regroup,
          refuel and ride with your mates. The whole route is marked, stages and liaisons, and you get the GPS files too.
        </Text>
        <Text style={gdBody}>
          Choose <strong style={gdStrong}>6 timed stages over {GRAVDURO.six.km} km</strong> or <strong style={gdStrong}>4 timed stages over {GRAVDURO.four.km} km</strong>.
          Any bike can take it on: there are categories for gravel bikes, mountain bikes and e-bikes.
        </Text>
      </GravDuroSection>

      <Section style={{ paddingTop: '24px' }}>
        <Img src={`${GD_EMAIL_ASSETS}/gd-kop-summit.jpg`} width="600" alt="A rider celebrating on the summit of Hans se Kop with the Overberg mountains behind" style={{ display: 'block', width: '100%', height: 'auto' }} />
      </Section>

      <GravDuroSection label="Stage 6, powered by Best Bikes" title="Conquer the Kop.">
        <Text style={gdBody}>
          The day ends on Hans se Kop: <strong style={gdStrong}>{GRAVDURO.kop.len} km and {GRAVDURO.kop.climb} m of climbing</strong> to the summit at{' '}
          {GRAVDURO.kop.summit} m. It's the last timed stage and the one everyone talks about at the finish. On the way you ride through Paul Cluver and
          Oak Valley, with exclusive access to the farm roads and the Kop.
        </Text>
        <Text style={gdBody}>Start training now. Your legs will thank you in May.</Text>
      </GravDuroSection>

      <GravDuroEntryBand now={at} campaign={CAMPAIGN} />

      <GravDuroSection label="Your entry includes">
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
          <tbody>
            {GRAVDURO.includes.map((item) => (
              <tr key={item}>
                <td width="22" style={{ width: '22px', verticalAlign: 'top', paddingTop: '9px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: GD.amber }} />
                </td>
                <td style={{ fontFamily: GD.body, fontSize: '15px', lineHeight: '1.5', color: GD.ink, padding: '4px 0', borderBottom: `1px solid ${GD.line}` }}>{item}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GravDuroSection>

      <GravDuroSection label="Rider Hub" title="Your GravDuro lives in the Rider Hub.">
        <Text style={gdBody}>
          The route and every timed stage on a map, the schedule, news before you travel, and an assistant that answers your questions day or night.
        </Text>
        <Section style={{ padding: '4px 0 6px' }}>
          <Link href={GRAVDURO.hub} target="_blank" style={gdButton}>Open the Rider Hub &rarr;</Link>
        </Section>
        <Text style={{ ...gdBody, margin: '16px 0 0' }}>
          <Link href={GRAVDURO.ask} target="_blank" style={gdTextLink}>Ask the GravDuro assistant</Link>
        </Text>
      </GravDuroSection>

      <GravDuroSection>
        <Section style={{ backgroundColor: GD.panel, borderLeft: `4px solid ${GD.amber}`, borderRadius: '6px', padding: '18px 20px' }}>
          <Text style={{ ...gdBody, color: GD.ink, fontWeight: 600, margin: '0 0 4px' }}>Coming up in a few days</Text>
          <Text style={{ ...gdBody, margin: '0' }}>
            We'll send you the full Red Cherry Events cycling calendar for {GRAVDURO.year}, so you can plan the rest of your riding year around GravDuro.
          </Text>
        </Section>
      </GravDuroSection>
    </GravDuroShell>
  )
}

export const template = {
  component: Email,
  subject: (data: Record<string, unknown>) => (data.firstName ? `${String(data.firstName)}, the Kop is calling: GravDuro 2027` : 'The Kop is calling: GravDuro 2027'),
  displayName: 'GravDuro sign-up confirmation',
  previewData: { firstName: 'Shaun', unsubscribeUrl: 'https://riderapp.redcherryevents.co.za/api/public/event-interest-unsubscribe?id=00000000-0000-0000-0000-000000000000' },
} satisfies TemplateEntry
