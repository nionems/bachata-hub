import type { Metadata } from 'next'
import AboutPageClient from './AboutPageClient'

export const metadata: Metadata = {
  title: "About Bachata.au — Australia's Bachata Community Hub",
  description: "Learn about bachata.au — Australia's dedicated bachata dance directory listing events, schools, instructors, DJs and festivals nationwide.",
  openGraph: {
    title: 'About Bachata.au',
    description: "Australia's dedicated bachata dance directory.",
  },
}

export default function Page() {
  return <AboutPageClient />
}
