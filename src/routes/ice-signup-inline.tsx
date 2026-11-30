import { createFileRoute } from '@tanstack/react-router';
import { IceInlineSignup } from '@/components/ice-inline-signup';

export const Route = createFileRoute('/ice-signup-inline')({
  head: () => ({ meta: [
    { title: 'Inner City Enduro 2027 | Get updates' },
    { name: 'description', content: 'Sign up for Inner City Enduro 2027 news: the date, entries and tickets. Baakens Valley, Gqeberha.' },
    { property: 'og:title', content: 'Inner City Enduro 2027 | Get updates' },
    { property: 'og:description', content: 'Sign up for Inner City Enduro 2027 news.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: IceSignupInline,
});

function IceSignupInline() {
  return <main className="ice-signup ice-signup--compact"><IceInlineSignup /></main>;
}
