import type { Metadata } from 'next'
import CompetitionPageClient from './CompetitionPageClient'

export const metadata: Metadata = {
  title: 'Bachata Dance Competitions Australia | Enter & Compete',
  description: 'Find upcoming Bachata dance competitions across Australia. Compete in Sydney, Melbourne, Brisbane and more. All levels welcome from beginner to advanced.',
  keywords: [
    'bachata competition australia',
    'bachata dance competition',
    'dance competition sydney',
    'bachata championship australia',
    'latin dance competition australia',
    'bachata contest',
    'bachata competition 2025',
    'dance contest australia',
    'bachata nationals australia',
  ],
  openGraph: {
    title: 'Bachata Dance Competitions Australia',
    description: 'Upcoming bachata competitions across Sydney, Melbourne, Brisbane and all of Australia.',
    url: 'https://bachata.au/competition',
    siteName: 'Bachata Australia',
    type: 'website',
  },
  alternates: {
    canonical: 'https://bachata.au/competition',
  },
}

export default function CompetitionPage() {
  return <CompetitionPageClient />
}
