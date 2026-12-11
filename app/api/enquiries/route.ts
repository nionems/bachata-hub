import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { entityId, entityType, entityName, name, email, phone, eventType, eventDate, message } = body

    if (!entityId || !entityType || !name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const db = getDb()
    await db.collection('enquiries').add({
      entityId,
      entityType,
      entityName,
      name,
      email,
      phone: phone || '',
      eventType: eventType || '',
      eventDate: eventDate || '',
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    if (cookieStore.get('admin_session')?.value !== 'true') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const snap = await db.collection('enquiries').orderBy('createdAt', 'desc').limit(200).get()
    const enquiries = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    return NextResponse.json(enquiries)
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
