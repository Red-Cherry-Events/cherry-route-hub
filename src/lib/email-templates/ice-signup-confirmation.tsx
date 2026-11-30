import * as React from 'react'

import { Link, Section, Text } from '@react-email/components'

import {
  ICE,
  ICE_ASSISTANT_URL,
  ICE_HERO_URL,
  IceIntroBlock,
  IceSectionHeading,
  IceShell,
  iceBlackButton,
  iceBody,
  iceHeading,
} from './ice-brand'
import type { TemplateEntry } from './registry'

interface Props {
  firstName?: string | null
}

const Email = ({ firstName }: Props) => (
  <IceShell
    preview="You're on the list for Inner City Enduro 2027 news: the date, entries and tickets."
    heroUrl={ICE_HERO_URL}
  >
    <IceIntroBlock label="Signed up" line1={`Thanks${firstName ? `, ${firstName}` : ''}.`} line2="You're in.">
      <Text style={{ ...iceBody, color: '#d8d8de', margin: '0' }}>
        You're on the list for Inner City Enduro 2027. We'll email you when the date is set, when entries open and when tickets go on sale.
      </Text>
    </IceIntroBlock>

    <IceSectionHeading label="ICE 2026" title="That's a wrap" />
    <Section style={{ padding: '12px 28px 0' }}>
      <Text style={iceBody}>
        Wade Young won the Pro class and the Red Bull Extreme Hill Climb, and Brian Capper won the Support class. The full live-stream replay, the results and the rider map are in the Rider Hub.
      </Text>
      <Section style={{ padding: '4px 0 0' }}>
        <Link href="https://riderhub.redcherryevents.co.za/my-events/inner-city-enduro-2026" target="_blank" style={iceBlackButton}>
          Watch the replay
        </Link>
      </Section>
    </Section>

    <IceSectionHeading title="What happens next" />
    <Section style={{ padding: '12px 28px 0' }}>
      <Text style={iceBody}>
        <strong style={{ color: ICE.black }}>The 2027 date.</strong> As soon as it's confirmed, you'll hear it from us.
      </Text>
      <Text style={iceBody}>
        <strong style={{ color: ICE.black }}>Entries and tickets.</strong> We'll let you know when Pro and Support entries open and when tickets go on sale.
      </Text>
      <Text style={iceBody}>
        <strong style={{ color: ICE.black }}>Follow along.</strong> Photos and videos from ICE 2026 are on{' '}
        <Link href="https://www.instagram.com/innercityenduro/" target="_blank" style={{ color: ICE.red, fontWeight: 700, textDecoration: 'underline' }}>Instagram</Link>,{' '}
        <Link href="https://www.facebook.com/innercityenduro/" target="_blank" style={{ color: ICE.red, fontWeight: 700, textDecoration: 'underline' }}>Facebook</Link> and{' '}
        <Link href="https://www.youtube.com/channel/UC29xar_ACueXjMRzctLYtmA" target="_blank" style={{ color: ICE.red, fontWeight: 700, textDecoration: 'underline' }}>YouTube</Link>.
      </Text>
    </Section>

    <Section style={{ padding: '22px 28px 30px' }}>
      <Section style={{ borderLeft: `4px solid ${ICE.red}`, backgroundColor: ICE.offWhite, padding: '16px 18px' }}>
        <Text style={{ ...iceHeading, fontSize: '16px', margin: '0 0 8px' }}>Got a question?</Text>
        <Text style={{ ...iceBody, fontSize: '13px' }}>
          Ask the Rider Hub assistant about the event, the course or the venue, any time of day.
        </Text>
        <Link href={ICE_ASSISTANT_URL} target="_blank" style={{ color: ICE.red, fontWeight: 700, fontSize: '13px', textDecoration: 'underline' }}>
          Ask the Rider Hub
        </Link>
      </Section>
    </Section>
  </IceShell>
)

export const template = {
  component: Email,
  subject: 'Thanks for signing up: Inner City Enduro 2027',
  displayName: 'ICE 2027 sign-up confirmation',
  previewData: { firstName: 'Shaun' },
} satisfies TemplateEntry
