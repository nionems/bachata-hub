import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/firebase-admin'
import { verifyAdminSession } from '@/lib/admin-session'

export const dynamic = 'force-dynamic'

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

export async function POST(request: Request) {
  const adminSession = cookies().get('admin_session')
  if (!await verifyAdminSession(adminSession?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { eventId, hot } = await request.json()
    if (!eventId || typeof hot !== 'boolean') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
    }

    const db = getDb()
    const ref = db.collection('featuredEvents').doc(eventId)
    if (hot) {
      await ref.set({ createdAt: new Date().toISOString() })
    } else {
      await ref.delete()
    }

    return NextResponse.json({ ok: true, eventId, hot })
  } catch (err) {
    console.error('Featured events toggle error:', err)
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}
