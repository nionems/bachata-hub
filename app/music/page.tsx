import type { Metadata } from 'next'
import MusicPageClient from './MusicPageClient'

export const metadata: Metadata = {
  title: 'Top 20 Bachata Songs — Most Popular Bachata Music 2025',
  description: 'Discover the top 20 most played bachata songs right now. Stream on YouTube, see view counts and find the hottest bachata tracks of 2025.',
  keywords: ['top bachata songs 2025', 'best bachata music', 'popular bachata songs', 'bachata playlist'],
  openGraph: {
    title: 'Top 20 Bachata Songs 2025',
    description: 'The most popular bachata songs right now — stream on YouTube.',
  },
}

export default function Page() {
  return <MusicPageClient />
}
