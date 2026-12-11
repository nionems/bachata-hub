import Link from 'next/link'
import Image from 'next/image'
import { headers } from 'next/headers'
import { Calendar, MapPin, ChevronRight, School, Users, Music2, Camera } from 'lucide-react'
import { getWeekEvents } from './actions/calendar-events'
import { makeCalEventId } from '@/lib/calendar-events'
import { getDb } from '@/lib/firebase-admin'
import { School as SchoolType } from '@/types/school'
import { Instructor } from '@/types/instructor'
import { Dj } from '@/types/dj'
import { HomeEventCard } from '@/components/home/HomeEventCard'
import { StickyEventBar } from '@/components/StickyEventBar'
import { schoolToSlug } from '@/lib/school-slug'

// Force dynamic so geo headers are read per-request.
// getWeekEvents has its own in-memory cache so Calendar API calls stay low.
export const dynamic = 'force-dynamic'

// 5-minute in-memory cache for Firestore data — avoids a cold read on every request
const CACHE_TTL = 5 * 60 * 1000
let _schoolsCache: SchoolType[] | null = null; let _schoolsCacheAt = 0
let _instructorsCache: Instructor[] | null = null; let _instructorsCacheAt = 0
let _djsCache: Dj[] | null = null; let _djsCacheAt = 0

const AU_STATES: Record<string, string> = {
  NSW: 'NSW', VIC: 'VIC', QLD: 'QLD',
  WA: 'WA', SA: 'SA', TAS: 'TAS', ACT: 'ACT', NT: 'NT',
}

// ── Data helpers ──────────────────────────────────────────────────────────────

function seedLikes(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return 4 + (Math.abs(h) % 24)
}

function formatCalEvent(ev: any): { id: string; name: string; date: string; time: string; city: string; imageUrl: string; eventLink: string; likes: number } {
  const start = ev.start?.dateTime || ev.start?.date || ''
  const startDate = start ? new Date(start) : null
  const date = startDate
    ? startDate.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })
    : 'TBD'
  const time = ev.start?.dateTime
    ? new Date(ev.start.dateTime).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })
    : 'All day'

  let imageUrl = ev.image || ''
  if (!imageUrl && ev.description) {
    // [image:URL] pattern — set by Firestore event conversion
    const imgTag = ev.description.match(/\[image:(https?:\/\/[^\]]+)\]/)
    if (imgTag) imageUrl = imgTag[1]
    // Google Drive thumbnail embedded in description
    if (!imageUrl) {
      const driveMatch = ev.description.match(/\/d\/([^\/\s"'\]]+)/)
      if (driveMatch) imageUrl = `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w600`
    }
  }

  const loc = ev.location || ''
  const city = (() => {
    if (/sydney|nsw/i.test(loc)) return 'Sydney, NSW'
    if (/melbourne|vic/i.test(loc)) return 'Melbourne, VIC'
    if (/brisbane|qld/i.test(loc)) return 'Brisbane, QLD'
    if (/perth|wa/i.test(loc)) return 'Perth, WA'
    if (/adelaide|sa/i.test(loc)) return 'Adelaide, SA'
    if (/canberra|act/i.test(loc)) return 'Canberra, ACT'
    if (/darwin|nt/i.test(loc)) return 'Darwin, NT'
    if (/hobart|tas/i.test(loc)) return 'Hobart, TAS'
    return loc.split(',').slice(-2).join(',').trim() || 'Australia'
  })()

  // Extract best external link from description
  let eventLink = ev.htmlLink || ''
  if (ev.description) {
    const m = ev.description.match(/https?:\/\/[^\s"'<>]*(facebook|humanitix|trybooking|eventbrite|meetup)[^\s"'<>]*/i)
    if (m) eventLink = m[0].trim()
  }

  return {
    id: makeCalEventId(ev.summary || '', start),
    name: ev.summary || 'Bachata Event',
    date,
    time,
    city,
    imageUrl: imageUrl || '',
    eventLink,
    likes: seedLikes(ev.summary || ''),
  }
}


async function getHotEventIds(): Promise<Set<string>> {
  try {
    const db = getDb()
    const snap = await db.collection('featuredEvents').get()
    return new Set(snap.docs.map(doc => doc.id))
  } catch {
    return new Set()
  }
}

async function getFeaturedSchools(userState?: string): Promise<SchoolType[]> {
  if (!_schoolsCache || Date.now() - _schoolsCacheAt >= CACHE_TTL) {
    try {
      const db = getDb()
      const snap = await db.collection('schools').get()
      _schoolsCache = (snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as SchoolType[])
        .filter(s => !s.status || s.status === 'approved')
      _schoolsCacheAt = Date.now()
    } catch {
      _schoolsCache = _schoolsCache ?? []
    }
  }
  const all = _schoolsCache!
  if (userState) {
    const inState = all.filter(s => s.state === userState)
    if (inState.length > 0) return inState.slice(0, 6)
  }
  return all.slice(0, 6)
}

async function getFeaturedInstructors(userState?: string): Promise<Instructor[]> {
  if (!_instructorsCache || Date.now() - _instructorsCacheAt >= CACHE_TTL) {
    try {
      const db = getDb()
      const snap = await db.collection('instructors').get()
      _instructorsCache = (snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Instructor[])
        .filter(i => !i.status || i.status === 'approved')
      _instructorsCacheAt = Date.now()
    } catch {
      _instructorsCache = _instructorsCache ?? []
    }
  }
  const all = _instructorsCache!
  if (userState) {
    const inState = all.filter(i => i.state === userState)
    if (inState.length > 0) return inState.slice(0, 6)
  }
  return all.slice(0, 6)
}

async function getFeaturedDjs(userState?: string): Promise<Dj[]> {
  if (!_djsCache || Date.now() - _djsCacheAt >= CACHE_TTL) {
    try {
      const db = getDb()
      const snap = await db.collection('djs').get()
      _djsCache = (snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Dj[])
        .filter(d => !d.status || d.status === 'approved')
      _djsCacheAt = Date.now()
    } catch {
      _djsCache = _djsCache ?? []
    }
  }
  const all = _djsCache!
  if (userState) {
    const inState = all.filter(d => d.state === userState)
    if (inState.length > 0) return inState.slice(0, 6)
  }
  return all.slice(0, 6)
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function Home() {
  // Read Vercel geo headers — available in production, absent in local dev
  const hdrs = await headers()
  const region = hdrs.get('x-vercel-ip-country-region') ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const userState = AU_STATES[region] ?? ''

  const [rawEvents, featuredSchools, featuredInstructors, featuredDjs, hotEventIds] = await Promise.all([
    getWeekEvents(undefined, userState || undefined).catch(() => []),
    getFeaturedSchools(userState || undefined),
    getFeaturedInstructors(userState || undefined),
    getFeaturedDjs(userState || undefined),
    getHotEventIds(),
  ])

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const events = rawEvents
    .filter((e: any) => {
      const s = e.start?.dateTime || e.start?.date
      return s && new Date(s) >= today
    })
    .sort((a: any, b: any) => {
      const aTime = new Date(a.start?.dateTime || a.start?.date || 0).getTime()
      const bTime = new Date(b.start?.dateTime || b.start?.date || 0).getTime()
      return aTime - bTime
    })
    .map((e: any) => formatCalEvent(e))

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">

      {/* Sticky event bar */}
      <StickyEventBar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-gray-950 pt-4 pb-6 border-b border-gray-100 dark:border-gray-800">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold text-amber-900 dark:text-white mb-4 leading-tight tracking-tight">
            Australia's Bachata Guide
          </h1>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 transition-colors"
            >
              <Calendar className="h-4 w-4" /> Upcoming Events
            </Link>
            <Link
              href="/instructors"
              className="inline-flex items-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:border-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Users className="h-4 w-4" /> Find Instructors
            </Link>
            <Link
              href="/djs"
              className="inline-flex items-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:border-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Music2 className="h-4 w-4" /> Find DJs
            </Link>
          </div>
        </div>
      </section>

      {/* ── EVENTS THIS WEEK ───────────────────────────────────────────────── */}
      <section className="py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100">
              Events this week{userCity ? ` near ${userCity}` : ''}
            </h2>
            <Link href="/events" className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
              See all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {events.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide" style={{ scrollSnapType: 'x mandatory' }}>
              {(events as ReturnType<typeof formatCalEvent>[]).map(event => (
                <HomeEventCard key={event.id} event={event} hot={hotEventIds.has(event.id)} />
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-gray-500 text-sm">
              {userCity ? `No events found near ${userCity} this week. ` : 'No events found this week. '}
              <Link href="/events" className="text-emerald-600 font-semibold">Browse all events →</Link>
            </div>
          )}
        </div>
      </section>

      {/* ── EXPLORE GRID (6 cards) ─────────────────────────────────────────── */}
      <section className="py-8 sm:py-10 bg-gray-50 dark:bg-gray-900">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100 mb-5">Explore</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {[
              { icon: <Calendar className="h-6 w-6 text-emerald-600" />, label: 'Events', href: '/events', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
              { icon: <MapPin className="h-6 w-6 text-violet-500" />, label: 'Festivals', href: '/festivals', bg: 'bg-violet-100 dark:bg-violet-900/30' },
              { icon: <School className="h-6 w-6 text-amber-500" />, label: 'Schools', href: '/schools', bg: 'bg-amber-100 dark:bg-amber-900/30' },
              { icon: <Users className="h-6 w-6 text-pink-500" />, label: 'Instructors', href: '/instructors', bg: 'bg-pink-100 dark:bg-pink-900/30' },
              { icon: <Music2 className="h-6 w-6 text-indigo-500" />, label: 'DJs', href: '/djs', bg: 'bg-indigo-100 dark:bg-indigo-900/30' },
              { icon: <Camera className="h-6 w-6 text-rose-500" />, label: 'Media', href: '/media', bg: 'bg-rose-100 dark:bg-rose-900/30' },
            ].map(({ icon, label, href, bg }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-center shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className={`${bg} rounded-xl p-2.5 transition-transform group-hover:scale-110`}>
                  {icon}
                </div>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── SCHOOLS ───────────────────────────────────────────────────────── */}
      {featuredSchools.length > 0 && (
        <section className="py-8 sm:py-10">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100">
                {userState ? `Bachata Schools in ${userState}` : 'Schools near you'}
              </h2>
              <Link href="/schools" className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                See all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {featuredSchools.map(school => (
                <Link
                  key={school.id}
                  href={school.website || `/schools`}
                  target={school.website ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-emerald-400 transition-colors shadow-sm"
                >
                  <div className="relative h-11 w-11 rounded-xl overflow-hidden flex-shrink-0 bg-gray-200 dark:bg-gray-700">
                    {school.imageUrl && (
                      <Image src={school.imageUrl} alt={school.name} fill className="object-cover" sizes="44px" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-900 dark:text-gray-100 truncate">{school.name}</p>
                    <p className="text-xs text-gray-500 truncate">{school.location || school.state}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── INSTRUCTORS ───────────────────────────────────────────────────── */}
      {featuredInstructors.length > 0 && (
        <section className="py-8 sm:py-10 bg-gray-50 dark:bg-gray-900">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100">
                {userState ? `Instructors in ${userState}` : 'Bachata Instructors'}
              </h2>
              <Link href="/instructors" className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                See all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {featuredInstructors.map(instructor => (
                <Link
                  key={instructor.id}
                  href={`/instructors/${schoolToSlug(instructor.name)}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-pink-400 transition-colors shadow-sm"
                >
                  <div className="relative h-11 w-11 rounded-full overflow-hidden flex-shrink-0 bg-pink-100 dark:bg-pink-900/30">
                    {instructor.imageUrl && (
                      <Image src={instructor.imageUrl} alt={instructor.name} fill className="object-cover" sizes="44px" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-900 dark:text-gray-100 truncate">{instructor.name}</p>
                    <p className="text-xs text-gray-500 truncate">{instructor.location || instructor.state}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── DJs ───────────────────────────────────────────────────────────── */}
      {featuredDjs.length > 0 && (
        <section className="py-8 sm:py-10">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100">
                {userState ? `Bachata DJs in ${userState}` : 'Bachata DJs'}
              </h2>
              <Link href="/djs" className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                See all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {featuredDjs.map(dj => (
                <Link
                  key={dj.id}
                  href={`/djs/${schoolToSlug(dj.name)}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-indigo-400 transition-colors shadow-sm"
                >
                  <div className="relative h-11 w-11 rounded-full overflow-hidden flex-shrink-0 bg-indigo-100 dark:bg-indigo-900/30">
                    {dj.imageUrl && (
                      <Image src={dj.imageUrl} alt={dj.name} fill className="object-cover" sizes="44px" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-900 dark:text-gray-100 truncate">{dj.name}</p>
                    <p className="text-xs text-gray-500 truncate">{dj.location || dj.state}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FOOTER CTA ────────────────────────────────────────────────────── */}
      <section className="bg-emerald-600 py-12 text-center">
        <div className="px-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">Ready to dance?</h2>
          <p className="text-emerald-100 text-sm mb-6">Find an event near you this week — free listing for all organisers.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/events" className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors">
              Browse events →
            </Link>
            <Link href="/events" className="rounded-full border border-white/40 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors">
              Add your event
            </Link>
          </div>
        </div>
      </section>

    </main>
  )
}
