import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MapPin, Globe, Instagram, Facebook, ArrowLeft, Star } from 'lucide-react'
import { getDb } from '@/lib/firebase-admin'
import { School } from '@/types/school'
import { schoolToSlug } from '@/lib/school-slug'
import { safeJsonLd } from '@/lib/json-ld'

export const revalidate = 300

async function getAllSchools(): Promise<School[]> {
  try {
    const db = getDb()
    const snap = await db.collection('schools').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as School))
      .filter(s => !s.status || s.status === 'approved')
  } catch {
    return []
  }
}

export async function generateStaticParams() {
  const schools = await getAllSchools()
  return schools.map(s => ({ slug: schoolToSlug(s.name) }))
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const schools = await getAllSchools()
  const school = schools.find(s => schoolToSlug(s.name) === params.slug)
  if (!school) return { title: 'School not found' }
  return {
    title: `${school.name} — Bachata Dance School in ${school.location}, ${school.state}`,
    description: school.comment
      ? school.comment.slice(0, 155)
      : `${school.name} offers bachata classes in ${school.location}, ${school.state}. Find class times, pricing and contact details.`,
    openGraph: {
      title: school.name,
      description: school.comment?.slice(0, 155) ?? `Bachata classes in ${school.location}`,
      images: school.imageUrl ? [{ url: school.imageUrl }] : [],
    },
    alternates: { canonical: `/schools/${schoolToSlug(school.name)}` },
  }
}

export default async function SchoolPage({ params }: { params: { slug: string } }) {
  const schools = await getAllSchools()
  const school = schools.find(s => schoolToSlug(s.name) === params.slug)
  if (!school) notFound()

  const nearby = schools
    .filter(s => s.state === school.state && s.id !== school.id)
    .slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DanceSchool',
    name: school.name,
    description: school.comment || `Bachata dance school in ${school.location}, ${school.state}`,
    image: school.imageUrl || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: school.location,
      addressRegion: school.state,
      addressCountry: 'AU',
    },
    url: school.website || undefined,
    sameAs: [school.instagramUrl, school.facebookUrl].filter(Boolean),
    ...(school.googleRating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: school.googleRating, reviewCount: school.googleReviewsCount ?? 1 } } : {}),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <div className="min-h-screen bg-gray-50">
        {/* Hero */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-emerald-900">
          {school.imageUrl && (
            <img
              src={school.imageUrl}
              alt={school.name}
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
            <Link
              href="/schools"
              className="inline-flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> All Schools
            </Link>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{school.name}</h1>
            <div className="flex items-center gap-1.5 text-white/80 mt-1 text-sm">
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{school.location}, {school.state}</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Main content */}
            <div className="md:col-span-2 space-y-6">

              {/* Dance styles */}
              {school.danceStyles?.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Dance Styles</h2>
                  <div className="flex flex-wrap gap-2">
                    {school.danceStyles.map(style => (
                      <span key={style} className="bg-emerald-100 text-emerald-800 text-sm font-medium px-3 py-1 rounded-full">
                        {style}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* About */}
              {school.comment && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">About</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">{school.comment}</p>
                </div>
              )}

              {/* Google rating */}
              {school.googleRating && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Google Rating</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-gray-800">{school.googleRating}</span>
                    <div className="flex">
                      {[1,2,3,4,5].map(i => (
                        <Star key={i} className={`h-5 w-5 ${i <= Math.round(school.googleRating!) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                      ))}
                    </div>
                    {school.googleReviewsCount && (
                      <span className="text-gray-500 text-sm">({school.googleReviewsCount} reviews)</span>
                    )}
                  </div>
                  {school.googleReviewsUrl && (
                    <a href={school.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline text-sm mt-2 inline-block">
                      Read reviews on Google →
                    </a>
                  )}
                </div>
              )}

              {/* Nearby schools */}
              {nearby.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Other Schools in {school.state}</h2>
                  <div className="space-y-3">
                    {nearby.map(s => (
                      <Link
                        key={s.id}
                        href={`/schools/${schoolToSlug(s.name)}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                      >
                        {s.imageUrl ? (
                          <img src={s.imageUrl} alt={s.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl">🎵</span>
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-800 group-hover:text-emerald-700 transition-colors">{s.name}</p>
                          <p className="text-sm text-gray-500">{s.location}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">

              {/* Links */}
              <div className="bg-white rounded-xl p-5 shadow-sm space-y-3">
                <h2 className="font-semibold text-gray-800">Links</h2>
                {school.website && (
                  <a href={school.website} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-emerald-700 hover:text-emerald-800 hover:underline text-sm">
                    <Globe className="h-4 w-4 flex-shrink-0" /> Website
                  </a>
                )}
                {school.instagramUrl && (
                  <a href={school.instagramUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-pink-600 hover:text-pink-700 hover:underline text-sm">
                    <Instagram className="h-4 w-4 flex-shrink-0" /> Instagram
                  </a>
                )}
                {school.facebookUrl && (
                  <a href={school.facebookUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:underline text-sm">
                    <Facebook className="h-4 w-4 flex-shrink-0" /> Facebook
                  </a>
                )}
                {school.googleMapLink && (
                  <a href={school.googleMapLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:underline text-sm">
                    <MapPin className="h-4 w-4 flex-shrink-0" /> Google Maps
                  </a>
                )}
                {!school.website && !school.instagramUrl && !school.facebookUrl && !school.googleMapLink && (
                  <p className="text-gray-400 text-sm">No links available</p>
                )}
              </div>

              {/* Location */}
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <h2 className="font-semibold text-gray-800 mb-2">Location</h2>
                <p className="text-gray-600 text-sm">{school.location}, {school.state}, Australia</p>
                {school.googleMapLink && (
                  <a
                    href={school.googleMapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
                  >
                    View on Google Maps
                  </a>
                )}
              </div>

              {/* CTA */}
              <div className="bg-emerald-600 rounded-xl p-5 text-white">
                <h2 className="font-semibold mb-1">Own this school?</h2>
                <p className="text-white/80 text-sm mb-3">Update your listing or add more details.</p>
                <Link
                  href="/community"
                  className="block w-full text-center bg-white text-emerald-700 font-semibold text-sm py-2 rounded-lg hover:bg-emerald-50 transition-colors"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
