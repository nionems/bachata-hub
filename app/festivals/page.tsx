import type { Metadata } from 'next'
import FestivalsPage from './FestivalsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Festival } from '@/types/festival'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Bachata Festivals in Australia & Worldwide - Dates & Tickets',
  description: 'Discover upcoming bachata festivals across Australia and internationally. Full schedule, artist line-ups, ticket links and accommodation tips.',
  keywords: [
    'bachata festivals australia',
    'bachata festival 2025',
    'bachata festival 2026',
    'bachata festival sydney',
    'bachata festival melbourne',
    'latin dance festival australia',
    'bachata congress australia',
    'bachata congress 2025',
    'latin festival australia',
    'salsa bachata festival',
    'bachata weekend australia',
    'dance festival australia',
    'bachata event tickets',
  ],
  openGraph: {
    title: 'Bachata Festivals in Australia & Worldwide',
    description: 'Upcoming bachata festivals — full schedule, artists and ticket links.',
  },
}

async function getFestivals(): Promise<Festival[]> {
  try {
    const db = getDb()
    const snap = await db.collection('festivals').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((f: any) => f.published !== false && (!f.status || f.status === 'approved')) as Festival[]
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getFestivals()
  return <FestivalsPage initialData={initialData} />
}
