import type { Metadata } from 'next'
import { headers } from 'next/headers'
import InstructorsPage from './InstructorsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Instructor } from '@/types/instructor'

export const dynamic = 'force-dynamic'

const AU_STATES: Record<string, string> = {
  NSW: 'NSW', VIC: 'VIC', QLD: 'QLD',
  WA: 'WA', SA: 'SA', TAS: 'TAS', ACT: 'ACT', NT: 'NT',
}

let _instructorsCache: Instructor[] | null = null
let _instructorsCacheAt = 0

export const metadata: Metadata = {
  title: 'Bachata Instructors in Australia - Find a Teacher Near You',
  description: 'Connect with professional bachata instructors across Sydney, Melbourne, Brisbane, Perth and Adelaide. Private lessons, group classes and workshops.',
  keywords: [
    'bachata instructor australia',
    'bachata teacher sydney',
    'bachata teacher melbourne',
    'bachata teacher brisbane',
    'bachata private lessons australia',
    'bachata lessons near me',
    'learn bachata instructor',
    'latin dance instructor australia',
    'bachata classes near me',
    'bachata teacher near me',
    'private bachata lessons sydney',
    'private bachata lessons melbourne',
    'bachata dance teacher',
    'hire bachata instructor',
  ],
  openGraph: {
    title: 'Bachata Instructors in Australia',
    description: 'Find professional bachata instructors for private lessons and group classes near you.',
  },
}

const CACHE_TTL = 5 * 60 * 1000
async function getInstructors(): Promise<Instructor[]> {
  if (_instructorsCache && Date.now() - _instructorsCacheAt < CACHE_TTL) return _instructorsCache
  try {
    const db = getDb()
    const snap = await db.collection('instructors').get()
    _instructorsCache = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((i: any) => !i.status || i.status === 'approved') as Instructor[]
    _instructorsCacheAt = Date.now()
    return _instructorsCache
  } catch {
    return _instructorsCache ?? []
  }
}

export default async function Page() {
  const hdrs = await headers()
  const userState = AU_STATES[hdrs.get('x-vercel-ip-country-region') ?? ''] ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const initialData = await getInstructors()
  return <InstructorsPage initialData={initialData} userState={userState} userCity={userCity} />
}
