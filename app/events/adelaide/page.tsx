import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Adelaide - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Adelaide, SA. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata adelaide',
    'bachata events adelaide',
    'bachata classes adelaide',
    'bachata social adelaide',
    'latin dance adelaide',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/adelaide' },
  openGraph: {
    title: 'Bachata Events in Adelaide - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Adelaide, SA. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/adelaide',
  },
}

export default function AdelaideEventsPage() {
  return <EventsPageContent defaultCity="adelaide" />
}
