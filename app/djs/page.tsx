import type { Metadata } from 'next'
import DJsPage from './DjsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Dj } from '@/types/dj'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Bachata DJs in Australia - Book for Events & Festivals',
  description: 'Find and book bachata DJs across Australia for events, festivals and social nights. Browse DJ profiles, music styles and availability.',
  keywords: ['bachata DJ Australia', 'latin DJ Sydney', 'bachata DJ Melbourne', 'hire bachata DJ', 'latin music DJ Australia'],
  openGraph: {
    title: 'Bachata DJs in Australia',
    description: 'Find and book bachata DJs across Australia for events and festivals.',
  },
}

async function getDJs(): Promise<Dj[]> {
  try {
    const db = getDb()
    const snap = await db.collection('djs').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((d: any) => !d.status || d.status === 'approved') as Dj[]
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getDJs()
  return <DJsPage initialData={initialData} />
}
