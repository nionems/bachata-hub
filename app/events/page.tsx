import type { Metadata } from 'next'
import EventsPageContent from './EventsPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events in Australia - Classes, Socials & Festivals',
  description: 'Find upcoming bachata events across Australia. Classes, social dancing, festivals and workshops in Sydney, Melbourne, Brisbane, Perth, Adelaide, Gold Coast and more.',
  keywords: [
    'bachata events', 'bachata australia', 'bachata classes', 'bachata social',
    'bachata sydney', 'bachata melbourne', 'bachata brisbane', 'bachata perth',
    'latin dance events', 'latin dancing australia', 'bachata workshop',
    'salsa bachata events', 'bachata festivals australia',
  ],
  alternates: {
    canonical: '/events',
  },
  openGraph: {
    title: 'Bachata Events in Australia - Classes, Socials & Festivals',
    description: 'Find upcoming bachata events across Australia. Classes, social dancing, festivals and workshops near you.',
    url: 'https://bachata.au/events',
  },
}

export default function EventsPage() {
  return <EventsPageContent />
}
