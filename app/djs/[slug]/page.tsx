import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MapPin, Instagram, Facebook, Music, ArrowLeft } from 'lucide-react'
import { getDb } from '@/lib/firebase-admin'
import { Dj } from '@/types/dj'
import { schoolToSlug } from '@/lib/school-slug'
import { BookingEnquiryForm } from '@/components/BookingEnquiryForm'
import { safeJsonLd } from '@/lib/json-ld'

export const revalidate = 300

async function getAllDJs(): Promise<Dj[]> {
  try {
    const db = getDb()
    const snap = await db.collection('djs').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Dj))
      .filter(d => !d.status || d.status === 'approved')
  } catch {
    return []
  }
}

export async function generateStaticParams() {
  const djs = await getAllDJs()
  return djs.map(d => ({ slug: schoolToSlug(d.name) }))
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const djs = await getAllDJs()
  const dj = djs.find(d => schoolToSlug(d.name) === params.slug)
  if (!dj) return { title: 'DJ not found' }
  return {
    title: `${dj.name} — Bachata DJ in ${dj.location}, ${dj.state}`,
    description: dj.comment
      ? dj.comment.slice(0, 155)
      : `${dj.name} is a bachata DJ based in ${dj.location}, ${dj.state}. Listen to their music and book them for your next event.`,
    openGraph: {
      title: dj.name,
      description: dj.comment?.slice(0, 155) ?? `Bachata DJ in ${dj.location}`,
      images: dj.imageUrl ? [{ url: dj.imageUrl }] : [],
    },
    alternates: { canonical: `/djs/${schoolToSlug(dj.name)}` },
  }
}

export default async function DJPage({ params }: { params: { slug: string } }) {
  const djs = await getAllDJs()
  const dj = djs.find(d => schoolToSlug(d.name) === params.slug)
  if (!dj) notFound()

  const nearby = djs
    .filter(d => d.state === dj.state && d.id !== dj.id)
    .slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: dj.name,
    jobTitle: 'Bachata DJ',
    description: dj.comment || `Bachata DJ based in ${dj.location}, ${dj.state}`,
    image: dj.imageUrl || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: dj.location,
      addressRegion: dj.state,
      addressCountry: 'AU',
    },
    sameAs: [dj.instagramLink, dj.facebookLink, dj.musicLink].filter(Boolean),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <div className="min-h-screen bg-gray-50">
        {/* Hero */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-indigo-900">
          {dj.imageUrl && (
            <img
              src={dj.imageUrl}
              alt={dj.name}
              className="absolute inset-0 w-full h-full object-cover object-top opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
            <Link
              href="/djs"
              className="inline-flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> All DJs
            </Link>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{dj.name}</h1>
            <div className="flex items-center gap-1.5 text-white/80 mt-1 text-sm">
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{dj.location}, {dj.state}</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Main content */}
            <div className="md:col-span-2 space-y-6">

              {/* Dance styles */}
              {dj.danceStyles?.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Music Styles</h2>
                  <div className="flex flex-wrap gap-2">
                    {dj.danceStyles.map(style => (
                      <span key={style} className="bg-indigo-100 text-indigo-800 text-sm font-medium px-3 py-1 rounded-full">
                        {style}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* About */}
              {dj.comment && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">About</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">{dj.comment}</p>
                </div>
              )}

              {/* Nearby DJs */}
              {nearby.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Other DJs in {dj.state}</h2>
                  <div className="space-y-3">
                    {nearby.map(d => (
                      <Link
                        key={d.id}
                        href={`/djs/${schoolToSlug(d.name)}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                      >
                        {d.imageUrl ? (
                          <img src={d.imageUrl} alt={d.name} className="w-12 h-12 rounded-lg object-cover object-top flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl">🎧</span>
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-800 group-hover:text-indigo-700 transition-colors">{d.name}</p>
                          <p className="text-sm text-gray-500">{d.location}</p>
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
                {dj.musicLink && (
                  <a href={dj.musicLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 hover:underline text-sm">
                    <Music className="h-4 w-4 flex-shrink-0" /> Listen to Music
                  </a>
                )}
                {dj.instagramLink && (
                  <a href={dj.instagramLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-pink-600 hover:text-pink-700 hover:underline text-sm">
                    <Instagram className="h-4 w-4 flex-shrink-0" /> Instagram
                  </a>
                )}
                {dj.facebookLink && (
                  <a href={dj.facebookLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:underline text-sm">
                    <Facebook className="h-4 w-4 flex-shrink-0" /> Facebook
                  </a>
                )}
                {!dj.musicLink && !dj.instagramLink && !dj.facebookLink && (
                  <p className="text-gray-400 text-sm">No links available</p>
                )}
              </div>

              {/* Location */}
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <h2 className="font-semibold text-gray-800 mb-2">Location</h2>
                <p className="text-gray-600 text-sm">{dj.location}, {dj.state}, Australia</p>
              </div>

              {/* Booking enquiry form */}
              <BookingEnquiryForm
                entityId={dj.id}
                entityType="dj"
                entityName={dj.name}
              />

              {/* CTA */}
              <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100 text-center">
                <p className="text-indigo-700 text-xs">Are you this DJ? <Link href="/community" className="font-semibold underline">Contact us</Link> to update your profile.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
