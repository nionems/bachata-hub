import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'
import admin from 'firebase-admin'

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDb()
    await db.collection('instructors').doc(params.id).update({
      clickCount: admin.firestore.FieldValue.increment(1),
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
