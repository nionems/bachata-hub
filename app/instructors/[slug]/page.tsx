import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MapPin, Instagram, Facebook, Mail, ArrowLeft, DollarSign } from 'lucide-react'
import { getDb } from '@/lib/firebase-admin'
import { Instructor } from '@/types/instructor'
import { schoolToSlug } from '@/lib/school-slug'
import { BookingEnquiryForm } from '@/components/BookingEnquiryForm'
import { safeJsonLd } from '@/lib/json-ld'

export const revalidate = 300

async function getAllInstructors(): Promise<Instructor[]> {
  try {
    const db = getDb()
    const snap = await db.collection('instructors').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Instructor))
      .filter(i => !i.status || i.status === 'approved')
  } catch {
    return []
  }
}

export async function generateStaticParams() {
  const instructors = await getAllInstructors()
  return instructors.map(i => ({ slug: schoolToSlug(i.name) }))
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const instructors = await getAllInstructors()
  const instructor = instructors.find(i => schoolToSlug(i.name) === params.slug)
  if (!instructor) return { title: 'Instructor not found' }
  return {
    title: `${instructor.name} — Bachata Instructor in ${instructor.location}, ${instructor.state}`,
    description: instructor.comment
      ? instructor.comment.slice(0, 155)
      : `${instructor.name} teaches bachata in ${instructor.location}, ${instructor.state}. Book private lessons today.`,
    openGraph: {
      title: instructor.name,
      description: instructor.comment?.slice(0, 155) ?? `Bachata instructor in ${instructor.location}`,
      images: instructor.imageUrl ? [{ url: instructor.imageUrl }] : [],
    },
    alternates: { canonical: `/instructors/${schoolToSlug(instructor.name)}` },
  }
}

export default async function InstructorPage({ params }: { params: { slug: string } }) {
  const instructors = await getAllInstructors()
  const instructor = instructors.find(i => schoolToSlug(i.name) === params.slug)
  if (!instructor) notFound()

  const nearby = instructors
    .filter(i => i.state === instructor.state && i.id !== instructor.id)
    .slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: instructor.name,
    jobTitle: 'Bachata Dance Instructor',
    description: instructor.comment || `Bachata dance instructor in ${instructor.location}, ${instructor.state}`,
    image: instructor.imageUrl || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: instructor.location,
      addressRegion: instructor.state,
      addressCountry: 'AU',
    },
    sameAs: [instructor.instagramLink, instructor.facebookLink].filter(Boolean),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      <div className="min-h-screen bg-gray-50">
        {/* Hero */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-purple-900">
          {instructor.imageUrl && (
            <img
              src={instructor.imageUrl}
              alt={instructor.name}
              className="absolute inset-0 w-full h-full object-cover object-top opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
            <Link
              href="/instructors"
              className="inline-flex items-center gap-1 text-white/70 hover:text-white text-sm mb-3 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> All Instructors
            </Link>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{instructor.name}</h1>
            <div className="flex items-center gap-1.5 text-white/80 mt-1 text-sm">
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{instructor.location}, {instructor.state}</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {/* Main content */}
            <div className="md:col-span-2 space-y-6">

              {/* Dance styles */}
              {instructor.danceStyles?.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Dance Styles</h2>
                  <div className="flex flex-wrap gap-2">
                    {instructor.danceStyles.map(style => (
                      <span key={style} className="bg-purple-100 text-purple-800 text-sm font-medium px-3 py-1 rounded-full">
                        {style}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* About */}
              {instructor.comment && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">About</h2>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">{instructor.comment}</p>
                </div>
              )}

              {/* Nearby instructors */}
              {nearby.length > 0 && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-3">Other Instructors in {instructor.state}</h2>
                  <div className="space-y-3">
                    {nearby.map(i => (
                      <Link
                        key={i.id}
                        href={`/instructors/${schoolToSlug(i.name)}`}
                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                      >
                        {i.imageUrl ? (
                          <img src={i.imageUrl} alt={i.name} className="w-12 h-12 rounded-lg object-cover object-top flex-shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xl">💃</span>
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-800 group-hover:text-purple-700 transition-colors">{i.name}</p>
                          <p className="text-sm text-gray-500">{i.location}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">

              {/* Private lessons price */}
              {instructor.privatePricePerHour && (
                <div className="bg-white rounded-xl p-5 shadow-sm">
                  <h2 className="font-semibold text-gray-800 mb-2">Private Lessons</h2>
                  <div className="flex items-center gap-2 text-purple-700">
                    <DollarSign className="h-5 w-5" />
                    <span className="text-lg font-bold">{instructor.privatePricePerHour}</span>
                    <span className="text-sm text-gray-500">/ hour</span>
                  </div>
                </div>
              )}

              {/* Links */}
              <div className="bg-white rounded-xl p-5 shadow-sm space-y-3">
                <h2 className="font-semibold text-gray-800">Links</h2>
                {instructor.instagramLink && (
                  <a href={instructor.instagramLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-pink-600 hover:text-pink-700 hover:underline text-sm">
                    <Instagram className="h-4 w-4 flex-shrink-0" /> Instagram
                  </a>
                )}
                {instructor.facebookLink && (
                  <a href={instructor.facebookLink} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:underline text-sm">
                    <Facebook className="h-4 w-4 flex-shrink-0" /> Facebook
                  </a>
                )}
                {instructor.emailLink && (
                  <a href={`mailto:${instructor.emailLink}`}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-700 hover:underline text-sm">
                    <Mail className="h-4 w-4 flex-shrink-0" /> Email
                  </a>
                )}
                {!instructor.instagramLink && !instructor.facebookLink && !instructor.emailLink && (
                  <p className="text-gray-400 text-sm">No links available</p>
                )}
              </div>

              {/* Location */}
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <h2 className="font-semibold text-gray-800 mb-2">Location</h2>
                <p className="text-gray-600 text-sm">{instructor.location}, {instructor.state}, Australia</p>
              </div>

              {/* Booking enquiry form */}
              <BookingEnquiryForm
                entityId={instructor.id}
                entityType="instructor"
                entityName={instructor.name}
              />

              {/* CTA */}
              <div className="bg-purple-50 rounded-xl p-4 border border-purple-100 text-center">
                <p className="text-purple-700 text-xs">Are you this instructor? <Link href="/community" className="font-semibold underline">Contact us</Link> to update your profile.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
