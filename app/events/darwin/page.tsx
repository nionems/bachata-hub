import type { Metadata } from 'next'
import EventsPageContent from '../EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Darwin - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events in Darwin, NT. Discover local bachata classes, social dancing nights, workshops and festivals near you.',
  keywords: [
    'bachata darwin',
    'bachata events darwin',
    'bachata classes darwin',
    'bachata social darwin',
    'latin dance darwin',
    'bachata australia',
    'bachata dancing',
  ],
  alternates: { canonical: '/events/darwin' },
  openGraph: {
    title: 'Bachata Events in Darwin - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events in Darwin, NT. Local classes, socials, workshops and festivals.',
    url: 'https://bachata.au/events/darwin',
  },
}

export default function DarwinEventsPage() {
  return <EventsPageContent defaultCity="darwin" />
}
