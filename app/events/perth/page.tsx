import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Perth - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Perth, WA. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata perth',
    'bachata events perth',
    'bachata classes perth',
    'bachata social perth',
    'latin dance perth',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/perth' },
  openGraph: {
    title: 'Bachata Events in Perth - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Perth, WA. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/perth',
  },
}

export default function PerthEventsPage() {
  return <EventsPageContent defaultCity="perth" />
}
