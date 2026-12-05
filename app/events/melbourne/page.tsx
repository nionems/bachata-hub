import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Melbourne - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Melbourne, VIC. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata melbourne',
    'bachata events melbourne',
    'bachata classes melbourne',
    'bachata social melbourne',
    'latin dance melbourne',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/melbourne' },
  openGraph: {
    title: 'Bachata Events in Melbourne - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Melbourne, VIC. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/melbourne',
  },
}

export default function MelbourneEventsPage() {
  return <EventsPageContent defaultCity="melbourne" />
}
