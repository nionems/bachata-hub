import Link from 'next/link'
import Image from 'next/image'
import { headers } from 'next/headers'
import { Calendar, MapPin, ChevronRight, ShoppingBag, School, Users, Music } from 'lucide-react'
import { getWeekEvents } from './actions/calendar-events'
import { getDb } from '@/lib/firebase-admin'
import { Shop } from '@/types/shop'
import { School as SchoolType } from '@/types/school'
import { CopyCodeButton } from '@/components/home/CopyCodeButton'
import { StickyEventBar } from '@/components/StickyEventBar'

// Force dynamic so geo headers are read per-request.
// getWeekEvents has its own in-memory cache so Calendar API calls stay low.
export const dynamic = 'force-dynamic'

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
    const m = ev.description.match(/\/d\/([^\/\s"']+)/)
    if (m) imageUrl = `https://drive.google.com/thumbnail?id=${m[1]}&sz=w600`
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
  try {
    const db = getDb()
    const snap = await db.collection('shops').where('status', '==', 'approved').where('condition', '==', 'New').get()
    const shops = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Shop[]
    const BRANDS = ['bailaz', 'pulse', 'fuego']
    const rank = (s: Shop) => { const i = BRANDS.findIndex(b => s.name.toLowerCase().includes(b)); return i === -1 ? BRANDS.length : i }
    return shops.filter(s => s.imageUrl).sort((a, b) => rank(a) - rank(b)).slice(0, 4)
  } catch {
    return []
  }
}

async function getFeaturedSchools(): Promise<SchoolType[]> {
  try {
    const db = getDb()
    const snap = await db.collection('schools').get()
    return (snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as SchoolType[])
      .filter(s => !s.status || s.status === 'approved')
      .slice(0, 6)
  } catch {
    return []
  }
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
    // Filter by state when we have one; falls back to all events otherwise
    getWeekEvents(undefined, userState || undefined).catch(() => []),
    getFeaturedShops(),
    getFeaturedSchools(),
  ])

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const events = rawEvents
    .filter((e: any) => {
      const s = e.start?.dateTime || e.start?.date
      return s && new Date(s) >= today
    })
    .slice(0, 4)
    .map((e: any) => formatCalEvent(e))

  const DEFAULT_CODE = 'BACHATAAU'

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">

      {/* Sticky event bar */}
      <StickyEventBar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="bg-white dark:bg-gray-950 pt-10 pb-6 border-b border-gray-100 dark:border-gray-800">
        <div className="mx-auto max-w-4xl px-4 text-center mb-8">
          <h1 className="text-3xl sm:text-5xl font-bold text-amber-900 dark:text-white mb-3 leading-tight tracking-tight">
            Australia's Bachata Guide
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base sm:text-lg mb-6 max-w-lg mx-auto">
            Events, schools and dance shoes — all in one place, Australia-wide.
          </p>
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
              {featuredShops.map(shoe => (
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(events as ReturnType<typeof formatCalEvent>[]).map(event => (
                <a
                  key={event.id}
                  href={event.eventLink || '#'}
                  target={event.eventLink ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="group relative rounded-xl overflow-hidden bg-gray-900 aspect-[3/4] flex flex-col justify-end shadow hover:shadow-lg transition-shadow"
                >
                  {event.imageUrl && (
                    <Image
                      src={event.imageUrl}
                      alt={event.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width:640px) 50vw, 25vw"
                    />
                  )}
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  {/* Date pill */}
                  <span className="absolute top-2 left-2 rounded-full bg-black/50 backdrop-blur-sm text-white text-[11px] font-medium px-2 py-0.5">
                    {event.date}{event.time !== 'All day' ? ` · ${event.time}` : ''}
                  </span>
                  <div className="relative p-3">
                    <p className="text-white text-xs font-semibold leading-tight mb-1 line-clamp-2">{event.name}</p>
                    <p className="text-white/70 text-[11px] flex items-center gap-1">
                      <MapPin className="h-3 w-3 flex-shrink-0" />{event.city}
                    </p>
                  </div>
                </a>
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
      <section className="bg-gray-950 py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid sm:grid-cols-2 gap-8 items-center">

            {/* Copy */}
            <div>
              <span className="inline-block text-xs font-bold tracking-wider uppercase text-emerald-400 mb-3">
                Official Bachata Shoes
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 leading-tight">
                Dance better in the right shoes
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed mb-5">
                We've curated Australia's best latin dance shoe brands — trusted by instructors and dancers nationwide.
                Use our exclusive code for an instant discount at checkout.
              </p>

              {/* Discount code */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Your discount</span>
                <span className="font-mono text-xl font-bold text-white bg-white/8 border border-dashed border-white/20 px-4 py-1.5 rounded-lg tracking-wider">
                  {DEFAULT_CODE}
                </span>
                <CopyCodeButton code={DEFAULT_CODE} />
              </div>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-600 transition-colors"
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
                  className="group bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-emerald-500/50 transition-colors"
                >
                  <div className="relative h-28 bg-white/5">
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
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-0.5">
                      {shoe.name.split(' ')[0]}
                    </p>
                    <p className="text-xs font-semibold text-white leading-tight truncate">{shoe.name}</p>
                    {shoe.price && <p className="text-xs font-bold text-emerald-400 mt-0.5">{shoe.price}</p>}
                  </div>
                </a>
              )) : (
                // Placeholder cards when no shoes loaded yet
                ['Bailaz Zara Heel', 'Pulse Pro Flat', 'Fuego Men\'s', 'More styles'].map((name, i) => (
                  <div key={i} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                    <div className="h-28 bg-gray-800 flex items-center justify-center text-3xl">
                      🥿
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-semibold text-white/80 leading-tight">{name}</p>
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
              <h2 className="text-lg font-bold text-amber-900 dark:text-gray-100">Schools near you</h2>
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
