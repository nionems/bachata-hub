import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Brisbane - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Brisbane, QLD. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata brisbane',
    'bachata events brisbane',
    'bachata classes brisbane',
    'bachata social brisbane',
    'latin dance brisbane',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/brisbane' },
  openGraph: {
    title: 'Bachata Events in Brisbane - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Brisbane, QLD. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/brisbane',
  },
}

export default function BrisbaneEventsPage() {
  return <EventsPageContent defaultCity="brisbane" />
}
