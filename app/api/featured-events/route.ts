import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'

export const revalidate = 60

export async function GET() {
  try {
    const db = getDb()
    const snap = await db.collection('featuredEvents').get()
    const ids = snap.docs.map(doc => doc.id)
    return NextResponse.json(ids)
  } catch {
    return NextResponse.json([])
  }
}
