import type { Metadata } from 'next'
import InstructorsPage from './InstructorsPageClient'
import { getDb } from '@/lib/firebase-admin'
import { Instructor } from '@/types/instructor'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Bachata Instructors in Australia - Find a Teacher Near You',
  description: 'Connect with professional bachata instructors across Sydney, Melbourne, Brisbane, Perth and Adelaide. Private lessons, group classes and workshops.',
  keywords: ['bachata instructor Australia', 'bachata teacher Sydney', 'bachata lessons Melbourne', 'latin dance instructor Australia'],
  openGraph: {
    title: 'Bachata Instructors in Australia',
    description: 'Find professional bachata instructors for private lessons and group classes near you.',
  },
}

async function getInstructors(): Promise<Instructor[]> {
  try {
    const db = getDb()
    const snap = await db.collection('instructors').get()
    return snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((i: any) => !i.status || i.status === 'approved') as Instructor[]
  } catch {
    return []
  }
}

export default async function Page() {
  const initialData = await getInstructors()
  return <InstructorsPage initialData={initialData} />
}
