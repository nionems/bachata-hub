import Link from 'next/link'
import Image from 'next/image'
import { headers } from 'next/headers'
import { Calendar, MapPin, ChevronRight, ShoppingBag, School, Users, Music } from 'lucide-react'
import { getWeekEvents } from './actions/calendar-events'
import { getDb } from '@/lib/firebase-admin'
import { Shop } from '@/types/shop'
import { School as SchoolType } from '@/types/school'
import { CopyCodeButton } from '@/components/home/CopyCodeButton'
import { HomeEventCard } from '@/components/home/HomeEventCard'
import { StickyEventBar } from '@/components/StickyEventBar'

// Force dynamic so geo headers are read per-request.
// getWeekEvents has its own in-memory cache so Calendar API calls stay low.
export const dynamic = 'force-dynamic'

// 5-minute in-memory cache for Firestore data — avoids a cold read on every request
const CACHE_TTL = 5 * 60 * 1000
let _shopsCache: Shop[] | null = null; let _shopsCacheAt = 0
let _schoolsCache: SchoolType[] | null = null; let _schoolsCacheAt = 0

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
    id: ev.id || ev.iCalUID || '',
    name: ev.summary || 'Bachata Event',
    date,
    time,
    city,
    imageUrl: imageUrl || '',
    eventLink,
    likes: seedLikes(ev.summary || ''),
  }
}

async function getFeaturedShops(): Promise<Shop[]> {
  if (_shopsCache && Date.now() - _shopsCacheAt < CACHE_TTL) return _shopsCache
  try {
    const db = getDb()
    const snap = await db.collection('shops').where('status', '==', 'approved').where('condition', '==', 'New').get()
    const shops = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Shop[]
    const BRANDS = ['bailaz', 'pulse', 'fuego']
    const rank = (s: Shop) => { const i = BRANDS.findIndex(b => s.name.toLowerCase().includes(b)); return i === -1 ? BRANDS.length : i }
    _shopsCache = shops.filter(s => s.imageUrl).sort((a, b) => rank(a) - rank(b)).slice(0, 4)
    _shopsCacheAt = Date.now()
    return _shopsCache
  } catch {
    return _shopsCache ?? []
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

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function Home() {
  // Read Vercel geo headers — available in production, absent in local dev
  const hdrs = await headers()
  const region = hdrs.get('x-vercel-ip-country-region') ?? ''
  const rawCity = hdrs.get('x-vercel-ip-city') ?? ''
  const userCity = rawCity ? decodeURIComponent(rawCity) : ''
  const userState = AU_STATES[region] ?? ''

  const [rawEvents, featuredShops, featuredSchools] = await Promise.all([
    // When state is known, fetch only that state's calendars + main calendar.
    // Falls back to all calendars when state is unknown (e.g. local dev, VPN).
    getWeekEvents(undefined, userState || undefined).catch(() => []),
    getFeaturedShops(),
    getFeaturedSchools(userState || undefined),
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

  const DEFAULT_CODE = 'BACHATAAU'

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">

      {/* Sticky event bar */}
      <StickyEventBar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-gray-950 pt-4 pb-6 border-b border-gray-100 dark:border-gray-800">
        <div className="mx-auto max-w-4xl px-4 text-center mb-6">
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
              href="/bachata-shoes"
              className="inline-flex items-center gap-2 rounded-full border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:border-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              🥿 Bachata Shoes
            </Link>
          </div>
        </div>

        {/* Shoes strip */}
        {featuredShops.length > 0 && (
          <div>
            <div className="flex items-center justify-between px-4 mb-3 mx-auto max-w-6xl">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Dance Shoes</span>
              <Link href="/shop" className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                See all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide" style={{ scrollSnapType: 'x mandatory' }}>
              {featuredShops.map((shoe, idx) => (
                <a
                  key={shoe.id}
                  href={shoe.website || shoe.instagramUrl || '/shop'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 w-36"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  <div className="relative h-36 w-36 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 mb-2">
                    {shoe.imageUrl && (
                      <Image
                        src={shoe.imageUrl}
                        alt={shoe.name}
                        fill
                        className="object-cover"
                        sizes="144px"
                        priority={idx === 0}
                      />
                    )}
                  </div>
                  <p className="text-xs font-semibold text-amber-900 dark:text-gray-100 truncate">{shoe.name}</p>
                  {shoe.price && <p className="text-xs font-bold text-emerald-600">{shoe.price}</p>}
                  <p className="text-[10px] text-gray-400 mt-0.5">Use: BACHATAAU</p>
                </a>
              ))}
              {/* See all card */}
              <Link
                href="/shop"
                className="flex-shrink-0 w-36 flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-gray-400 hover:border-emerald-400 hover:text-emerald-500 transition-colors"
                style={{ scrollSnapAlign: 'start' }}
              >
                <ShoppingBag className="h-6 w-6 mb-1" />
                <span className="text-xs font-semibold">View all</span>
              </Link>
            </div>
          </div>
        )}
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
                <HomeEventCard key={event.id} event={event} />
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

      {/* ── SHOES — revenue section ────────────────────────────────────────── */}
      <section className="bg-amber-50 dark:bg-gray-900 py-10 sm:py-14 border-t border-amber-100 dark:border-gray-800">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid sm:grid-cols-2 gap-8 items-center">

            {/* Copy */}
            <div>
              <span className="inline-block text-xs font-bold tracking-wider uppercase text-emerald-600 mb-3">
                Official Bachata Shoes
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-amber-900 dark:text-amber-200 mb-3 leading-tight">
                Dance better in the right shoes
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mb-5">
                We've curated Australia's best latin dance shoe brands — trusted by instructors and dancers nationwide.
                Use our exclusive code for an instant discount at checkout.
              </p>

              {/* Discount code */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Your discount</span>
                <span className="font-mono text-xl font-bold text-amber-900 dark:text-amber-200 bg-white dark:bg-gray-800 border border-dashed border-amber-300 dark:border-amber-700 px-4 py-1.5 rounded-lg tracking-wider">
                  {DEFAULT_CODE}
                </span>
                <CopyCodeButton code={DEFAULT_CODE} />
              </div>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" /> Shop Bachata Shoes
              </Link>
            </div>

            {/* Shoe cards */}
            <div className="grid grid-cols-2 gap-3">
              {featuredShops.length > 0 ? featuredShops.map(shoe => (
                <a
                  key={shoe.id}
                  href={shoe.website || shoe.instagramUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 rounded-xl overflow-hidden hover:border-emerald-400 hover:shadow-sm transition-all"
                >
                  <div className="relative h-28 bg-amber-50 dark:bg-gray-700">
                    {shoe.imageUrl && (
                      <Image
                        src={shoe.imageUrl}
                        alt={shoe.name}
                        fill
                        className="object-cover"
                        sizes="160px"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">
                      {shoe.name.split(' ')[0]}
                    </p>
                    <p className="text-xs font-semibold text-amber-900 dark:text-gray-100 leading-tight truncate">{shoe.name}</p>
                    {shoe.price && <p className="text-xs font-bold text-emerald-600 mt-0.5">{shoe.price}</p>}
                  </div>
                </a>
              )) : (
                // Placeholder cards when no shoes loaded yet
                ['Bailaz Zara Heel', 'Pulse Pro Flat', 'Fuego Men\'s', 'More styles'].map((name, i) => (
                  <div key={i} className="bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 rounded-xl overflow-hidden">
                    <div className="h-28 bg-amber-50 dark:bg-gray-700 flex items-center justify-center text-3xl">
                      🥿
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-semibold text-amber-900 dark:text-gray-200 leading-tight">{name}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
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
              { icon: <Music className="h-6 w-6 text-sky-500" />, label: 'Top 20', href: '/music', bg: 'bg-sky-100 dark:bg-sky-900/30' },
              { icon: <ShoppingBag className="h-6 w-6 text-emerald-500" />, label: 'Shoes', href: '/shop', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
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
