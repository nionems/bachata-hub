import type { Metadata } from 'next'
import CompetitionsPage from './CompetitionsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Competition } from '@/types/competition'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Bachata Competitions in Australia — Enter & Win',
  description: 'Find bachata dance competitions across Australia. Register, compete and win at bachata contests for all levels — solo, couples and team events.',
  keywords: ['bachata competition Australia', 'latin dance competition', 'bachata contest Sydney', 'dance competition Melbourne'],
  openGraph: {
    title: 'Bachata Competitions in Australia',
    description: 'Find and enter bachata dance competitions across Australia.',
  },
}

async function getCompetitions(): Promise<Competition[]> {
  try {
    const db = getDb()
    const snap = await db.collection('competitions').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((c: any) => !c.status || c.status === 'approved') as Competition[]
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getCompetitions()
  return <CompetitionsPage initialData={initialData} />
}
