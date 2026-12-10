import type { Metadata } from 'next'
import SchoolsPage from './SchoolsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { School } from '@/types/school'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Bachata Dance Schools in Australia - Find Classes Near You',
  description: 'Find bachata dance schools across Sydney, Melbourne, Brisbane, Perth, Adelaide and more. Compare classes, styles and pricing. Start dancing today.',
  keywords: ['bachata schools Australia', 'bachata classes Sydney', 'bachata classes Melbourne', 'dance schools Australia', 'latin dance classes'],
  openGraph: {
    title: 'Bachata Dance Schools in Australia',
    description: 'Find bachata dance schools across Sydney, Melbourne, Brisbane, Perth and more.',
  },
}

async function getSchools(): Promise<School[]> {
  try {
    const db = getDb()
    const snap = await db.collection('schools').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((s: any) => !s.status || s.status === 'approved') as School[]
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getSchools()
  return <SchoolsPage initialData={initialData} />
}
