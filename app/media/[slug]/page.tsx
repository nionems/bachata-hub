import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MapPin, Instagram, Facebook, Mail, ExternalLink, ArrowLeft } from 'lucide-react'
import { getDb } from '@/lib/firebase-admin'
import { Media } from '@/types/media'
import { schoolToSlug } from '@/lib/school-slug'
import { BookingEnquiryForm } from '@/components/BookingEnquiryForm'
import { safeJsonLd } from '@/lib/json-ld'

export const revalidate = 300

async function getAllMedia(): Promise<Media[]> {
  try {
    const db = getDb()
    const snap = await db.collection('media').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Media))
      .filter(m => !m.status || m.status === 'approved')
  } catch {
    return []
  }
}

export async function generateStaticParams() {
  const items = await getAllMedia()
  return items.map(m => ({ slug: schoolToSlug(m.name) }))
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const items = await getAllMedia()
  const item = items.find(m => schoolToSlug(m.name) === params.slug)
  if (!item) return { title: 'Media not found' }
  return {
    title: `${item.name} — Bachata Photographer/Videographer in ${item.location}, ${item.state}`,
    description: item.comment
      ? item.comment.slice(0, 155)
      : `${item.name} captures bachata moments in ${item.location}, ${item.state}. See their portfolio and book them for your next event.`,
    openGraph: {
      title: item.name,
      description: item.comment?.slice(0, 155) ?? `Bachata photographer/videographer in ${item.location}`,
      images: item.imageUrl ? [{ url: item.imageUrl }] : [],
    },
    alternates: { canonical: `/media/${schoolToSlug(item.name)}` },
  }
}

export default async function MediaPersonPage({ params }: { params: { slug: string } }) {
  const items = await getAllMedia()
  const item = items.find(m => schoolToSlug(m.name) === params.slug)
  if (!item) notFound()

  const nearby = items
    .filter(m => m.state === item.state && m.id !== item.id)
    .slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: item.name,
    jobTitle: 'Bachata Photographer & Videographer',
    description: item.comment || `Bachata photographer/videographer in ${item.location}, ${item.state}`,
    image: item.imageUrl || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: item.location,
      addressRegion: item.state,
      addressCountry: 'AU',
    },
    sameAs: [item.instagramLink, item.facebookLink, item.mediaLink, item.mediaLink2].filter(Boolean),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <div className="min-h-screen bg-gray-50">
        {/* Hero */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-rose-900">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="absolute inset-0 w-full h-full object-cover object-top opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
            <Link
              href="/media"
              className="inline-flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> All Media
            </Link>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{item.name}</h1>
            <div className="flex items-center gap-1.5 text-white/80 mt-1 text-sm">
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{item.location}, {item.state}</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Main content */}
            <div className="md:col-span-2 space-y-6">

              {/* About */}
              {item.comment && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">About</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">{item.comment}</p>
                </div>
              )}

              {/* Nearby */}
              {nearby.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Other Photographers/Videographers in {item.state}</h2>
                  <div className="space-y-3">
                    {nearby.map(m => (
                      <Link
                        key={m.id}
                        href={`/media/${schoolToSlug(m.name)}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                      >
                        {m.imageUrl ? (
                          <img src={m.imageUrl} alt={m.name} className="w-12 h-12 rounded-lg object-cover object-top flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-rose-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl">📸</span>
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-800 group-hover:text-rose-700 transition-colors">{m.name}</p>
                          <p className="text-sm text-gray-500">{m.location}</p>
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
                {item.mediaLink && (
                  <a href={item.mediaLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-rose-600 hover:text-rose-700 hover:underline text-sm">
                    <ExternalLink className="h-4 w-4 flex-shrink-0" /> Portfolio
                  </a>
                )}
                {item.mediaLink2 && (
                  <a href={item.mediaLink2} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-rose-600 hover:text-rose-700 hover:underline text-sm">
                    <ExternalLink className="h-4 w-4 flex-shrink-0" /> Portfolio 2
                  </a>
                )}
                {item.instagramLink && (
                  <a href={item.instagramLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-pink-600 hover:text-pink-700 hover:underline text-sm">
                    <Instagram className="h-4 w-4 flex-shrink-0" /> Instagram
                  </a>
                )}
                {item.facebookLink && (
                  <a href={item.facebookLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:underline text-sm">
                    <Facebook className="h-4 w-4 flex-shrink-0" /> Facebook
                  </a>
                )}
                {item.emailLink && (
                  <a href={`mailto:${item.emailLink}`}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-700 hover:underline text-sm">
                    <Mail className="h-4 w-4 flex-shrink-0" /> Email
                  </a>
                )}
                {!item.mediaLink && !item.mediaLink2 && !item.instagramLink && !item.facebookLink && !item.emailLink && (
                  <p className="text-gray-400 text-sm">No links available</p>
                )}
              </div>

              {/* Location */}
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <h2 className="font-semibold text-gray-800 mb-2">Location</h2>
                <p className="text-gray-600 text-sm">{item.location}, {item.state}, Australia</p>
              </div>

              {/* Booking enquiry form */}
              <BookingEnquiryForm
                entityId={item.id}
                entityType="media"
                entityName={item.name}
              />

              {/* CTA */}
              <div className="bg-rose-50 rounded-xl p-4 border border-rose-100 text-center">
                <p className="text-rose-700 text-xs">Are you this photographer? <Link href="/community" className="font-semibold underline">Contact us</Link> to update your profile.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
