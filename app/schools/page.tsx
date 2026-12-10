import type { Metadata } from 'next'
import { headers } from 'next/headers'
import SchoolsPage from './SchoolsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { School } from '@/types/school'

export const dynamic = 'force-dynamic'

const AU_STATES: Record<string, string> = {
  NSW: 'NSW', VIC: 'VIC', QLD: 'QLD',
  WA: 'WA', SA: 'SA', TAS: 'TAS', ACT: 'ACT', NT: 'NT',
}

let _schoolsCache: School[] | null = null
let _schoolsCacheAt = 0

export const metadata: Metadata = {
  title: 'Bachata Dance Schools in Australia - Find Classes Near You',
  description: 'Find bachata dance schools across Sydney, Melbourne, Brisbane, Perth, Adelaide and more. Compare classes, styles and pricing. Start dancing today.',
  keywords: ['bachata schools Australia', 'bachata classes Sydney', 'bachata classes Melbourne', 'dance schools Australia', 'latin dance classes'],
  openGraph: {
    title: 'Bachata Dance Schools in Australia',
    description: 'Find bachata dance schools across Sydney, Melbourne, Brisbane, Perth and more.',
  },
}

const CACHE_TTL = 5 * 60 * 1000
async function getSchools(): Promise<School[]> {
  if (_schoolsCache && Date.now() - _schoolsCacheAt < CACHE_TTL) return _schoolsCache
  try {
    const db = getDb()
    const snap = await db.collection('schools').get()
    _schoolsCache = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((s: any) => !s.status || s.status === 'approved') as School[]
    _schoolsCacheAt = Date.now()
    return _schoolsCache
  } catch {
    return _schoolsCache ?? []
  }
}

export default async function Page() {
  const hdrs = await headers()
  const userState = AU_STATES[hdrs.get('x-vercel-ip-country-region') ?? ''] ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const initialData = await getSchools()
  return <SchoolsPage initialData={initialData} userState={userState} userCity={userCity} />
}
