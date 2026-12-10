import type { Metadata } from 'next'
import AccommodationsPage from './AccommodationsPageClient'
import { getDb } from '@/lib/firebase-admin'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Bachata Festival Accommodation in Australia — Stay Near Events',
  description: 'Find accommodation near bachata festivals and events across Australia. Hotels, Airbnb and dance-friendly stays for bachata weekends.',
  keywords: ['bachata festival accommodation', 'dance event accommodation Australia', 'stay near bachata festival'],
  openGraph: {
    title: 'Bachata Festival Accommodation Australia',
    description: 'Find the best stays near bachata festivals and events.',
  },
}

async function getAccommodations(): Promise<any[]> {
  try {
    const db = getDb()
    const snap = await db.collection('accommodations').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((a: any) => !a.status || a.status === 'approved')
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getAccommodations()
  return <AccommodationsPage initialData={initialData} />
}
