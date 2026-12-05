import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Gold Coast - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Gold Coast, QLD. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata gold coast',
    'bachata events gold coast',
    'bachata classes gold coast',
    'bachata social gold coast',
    'latin dance gold coast',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/gold-coast' },
  openGraph: {
    title: 'Bachata Events in Gold Coast - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Gold Coast, QLD. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/gold-coast',
  },
}

export default function GoldCoastEventsPage() {
  return <EventsPageContent defaultCity="gold-coast" />
}
