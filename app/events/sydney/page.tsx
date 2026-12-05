import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Sydney - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Sydney, NSW. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata sydney',
    'bachata events sydney',
    'bachata classes sydney',
    'bachata social sydney',
    'latin dance sydney',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/sydney' },
  openGraph: {
    title: 'Bachata Events in Sydney - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Sydney, NSW. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/sydney',
  },
}

export default function SydneyEventsPage() {
  return <EventsPageContent defaultCity="sydney" />
}
