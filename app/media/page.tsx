import type { Metadata } from 'next'
import { headers } from 'next/headers'
import MediaPage from './MediaPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Media } from '@/types/media'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Bachata Videographers & Photographers in Australia',
  description: 'Find bachata videographers and photographers across Australia. Book media professionals for events, festivals and dance performances.',
  keywords: ['bachata videographer Australia', 'latin dance photographer', 'bachata event photography', 'dance videographer Sydney'],
  openGraph: {
    title: 'Bachata Videographers & Photographers in Australia',
    description: 'Find and book media professionals for bachata events across Australia.',
  },
}

const AU_STATES: Record<string, string> = {
  NSW: 'NSW', VIC: 'VIC', QLD: 'QLD',
  WA: 'WA', SA: 'SA', TAS: 'TAS', ACT: 'ACT', NT: 'NT',
}

async function getMedia(): Promise<Media[]> {
  try {
    const db = getDb()
    const snap = await db.collection('medias').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((m: any) => !m.status || m.status === 'approved')
      .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || '')) as Media[]
  } catch {
    return []
  }
}

export default async function Page() {
  const hdrs = await headers()
  const userState = AU_STATES[hdrs.get('x-vercel-ip-country-region') ?? ''] ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const initialData = await getMedia()
  return <MediaPage initialData={initialData} userState={userState} userCity={userCity} />
}
