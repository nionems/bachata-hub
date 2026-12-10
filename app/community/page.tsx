import type { Metadata } from 'next'
import CommunityPageClient from './CommunityPageClient'

export const metadata: Metadata = {
  title: 'Bachata Australia Community | Join 1000+ Dancers',
  description: 'Join the Bachata Australia community. Get event updates, exclusive perks and connect with bachata dancers across Sydney, Melbourne, Brisbane and all of Australia.',
  keywords: [
    'bachata australia community',
    'bachata newsletter australia',
    'bachata dancers australia',
    'latin dance community australia',
    'bachata sydney community',
    'bachata melbourne community',
    'join bachata australia',
    'bachata events newsletter',
  ],
  openGraph: {
    title: 'Bachata Australia Community | Join 1000+ Dancers',
    description: 'Join 1000+ bachata dancers. Be first to know about events, win tickets and exclusive perks.',
    url: 'https://bachata.au/community',
    siteName: 'Bachata Australia',
    type: 'website',
  },
  alternates: {
    canonical: 'https://bachata.au/community',
  },
}

export default function CommunityPage() {
  return <CommunityPageClient />
}
