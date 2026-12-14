import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/firebase-admin'
import { verifyAdminSession } from '@/lib/admin-session'

export async function GET() {
  const adminSession = cookies().get('admin_session')
  if (!await verifyAdminSession(adminSession?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const db = getDb()
    const eventsSnapshot = await db.collection('events').get()
    const events = eventsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    // Return all events (including unpublished) for admin
    return NextResponse.json(events)
  } catch (error) {
    console.error('Error fetching events:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
} 