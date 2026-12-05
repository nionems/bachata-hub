import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Hobart - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Hobart, TAS. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata hobart',
    'bachata events hobart',
    'bachata classes hobart',
    'bachata social hobart',
    'latin dance hobart',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/hobart' },
  openGraph: {
    title: 'Bachata Events in Hobart - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Hobart, TAS. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/hobart',
  },
}

export default function HobartEventsPage() {
  return <EventsPageContent defaultCity="hobart" />
}
