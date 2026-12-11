import * as React from 'react';
import { Heading, Text } from '@react-email/components';
import { EmailShell, h1, text } from './theme';
import type { TemplateEntry } from './registry';

interface Props { question?: string; reply?: string; who?: string; event?: string }
const Email = ({ question, reply, who, event }: Props) => (
  <EmailShell preview={`New chat question: ${question ?? ''}`.slice(0, 90)} siteName="Rider Hub">
    <Heading style={h1}>New chat question</Heading>
    <Text style={text}>From: {who || 'Visitor (not signed in)'}<br />Event: {event || 'General'}</Text>
    <Text style={{ ...text, whiteSpace: 'pre-wrap' }}>{question}</Text>
    {reply ? <Text style={{ ...text, whiteSpace: 'pre-wrap', color: '#666' }}>Bot replied: {reply}</Text> : null}
    <Text style={text}>Answer it in Rider Hub under Admin, Bot log.</Text>
  </EmailShell>
);
export const template = { component: Email, subject: (d: Record<string, any>) => `Chat question: ${String(d.question ?? '').slice(0, 60)}`, displayName: 'Chat question needs the team', to: 'team@redcherryevents.co.za' } satisfies TemplateEntry;
