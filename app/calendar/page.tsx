import type { Metadata } from 'next'
import CalendarPageClient from './CalendarPageClient'

export const metadata: Metadata = {
  title: 'Bachata Events Calendar Australia | Sydney, Melbourne, Brisbane',
  description: 'The complete Australian Bachata events calendar. Find socials, workshops, festivals and classes near you in Sydney, Melbourne, Brisbane, Perth and more. Updated daily.',
  keywords: [
    'bachata calendar australia',
    'bachata events sydney',
    'bachata events melbourne',
    'bachata events brisbane',
    'bachata socials near me',
    'latin dance calendar australia',
    'bachata classes australia',
    'dance events australia',
    'bachata workshops',
    'salsa bachata events',
  ],
  openGraph: {
    title: 'Bachata Events Calendar Australia',
    description: 'Find bachata socials, workshops and festivals across Australia. Updated daily.',
    url: 'https://bachata.au/calendar',
    siteName: 'Bachata Australia',
    type: 'website',
  },
  alternates: {
    canonical: 'https://bachata.au/calendar',
  },
}

export default function CalendarPage() {
  return <CalendarPageClient />
}
