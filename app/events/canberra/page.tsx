import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Canberra - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Canberra, ACT. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata canberra',
    'bachata events canberra',
    'bachata classes canberra',
    'bachata social canberra',
    'latin dance canberra',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/canberra' },
  openGraph: {
    title: 'Bachata Events in Canberra - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Canberra, ACT. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/canberra',
  },
}

export default function CanberraEventsPage() {
  return <EventsPageContent defaultCity="canberra" />
}
