import type { Metadata } from 'next'
import { headers } from 'next/headers'
import MediaPage from './MediaPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Media } from '@/types/media'

export const dynamic = 'force-dynamic'

let _mediaCache: Media[] | null = null
let _mediaCacheAt = 0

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

const CACHE_TTL = 5 * 60 * 1000
async function getMedia(): Promise<Media[]> {
  if (_mediaCache && Date.now() - _mediaCacheAt < CACHE_TTL) return _mediaCache
  try {
    const db = getDb()
    const snap = await db.collection('medias').get()
    _mediaCache = snap.docs
      .map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? data.createdAt ?? null,
          updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? data.updatedAt ?? null,
        }
      })
      .filter((m: any) => !m.status || m.status === 'approved')
      .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || '')) as Media[]
    _mediaCacheAt = Date.now()
    return _mediaCache
  } catch {
    return _mediaCache ?? []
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
