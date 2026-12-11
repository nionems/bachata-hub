import { MetadataRoute } from 'next'
import { getDb } from '@/lib/firebase-admin'
import { schoolToSlug } from '@/lib/school-slug'

const CITIES = ['sydney', 'melbourne', 'brisbane', 'gold-coast', 'perth', 'adelaide', 'canberra', 'darwin', 'hobart']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://bachata.au'

  let schoolSlugs: string[] = []
  try {
    const db = getDb()
    const snap = await db.collection('schools').get()
    schoolSlugs = snap.docs
      .map(doc => doc.data())
      .filter((s: any) => !s.status || s.status === 'approved')
      .map((s: any) => schoolToSlug(s.name as string))
  } catch {}


  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/festivals`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/schools`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/instructors`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/djs`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/media`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/competitions`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calendar`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    // City-specific event pages for local SEO
    ...CITIES.map(city => ({
      url: `${baseUrl}/events/${city}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.85,
    })),
    {
      url: `${baseUrl}/bachata-shoes`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/community`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/competition`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    // Individual school pages
    ...schoolSlugs.map(slug => ({
      url: `${baseUrl}/schools/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    })),
  ]
} 