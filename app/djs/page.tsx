import type { Metadata } from 'next'
import { headers } from 'next/headers'
import DJsPage from './DjsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Dj } from '@/types/dj'

export const dynamic = 'force-dynamic'

const AU_STATES: Record<string, string> = {
  NSW: 'NSW', VIC: 'VIC', QLD: 'QLD',
  WA: 'WA', SA: 'SA', TAS: 'TAS', ACT: 'ACT', NT: 'NT',
}

let _djsCache: Dj[] | null = null
let _djsCacheAt = 0

export const metadata: Metadata = {
  title: 'Bachata DJs in Australia - Book for Events & Festivals',
  description: 'Find and book bachata DJs across Australia for events, festivals and social nights. Browse DJ profiles, music styles and availability.',
  keywords: [
    'bachata dj australia',
    'latin dj sydney',
    'bachata dj melbourne',
    'bachata dj brisbane',
    'hire bachata dj',
    'latin music dj australia',
    'bachata dj for events',
    'latin dj hire australia',
    'salsa bachata dj',
    'latin dance dj australia',
    'bachata dj perth',
    'book latin dj australia',
  ],
  openGraph: {
    title: 'Bachata DJs in Australia',
    description: 'Find and book bachata DJs across Australia for events and festivals.',
  },
}

const CACHE_TTL = 5 * 60 * 1000
async function getDJs(): Promise<Dj[]> {
  if (_djsCache && Date.now() - _djsCacheAt < CACHE_TTL) return _djsCache
  try {
    const db = getDb()
    const snap = await db.collection('djs').get()
    _djsCache = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((d: any) => !d.status || d.status === 'approved') as Dj[]
    _djsCacheAt = Date.now()
    return _djsCache
  } catch {
    return _djsCache ?? []
  }
}

export default async function Page() {
  const hdrs = await headers()
  const userState = AU_STATES[hdrs.get('x-vercel-ip-country-region') ?? ''] ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const initialData = await getDJs()
  return <DJsPage initialData={initialData} userState={userState} userCity={userCity} />
}
