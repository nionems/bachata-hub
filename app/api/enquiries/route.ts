import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// Allowed entity types — anything else is rejected
const ALLOWED_TYPES = ['instructor', 'dj', 'media'] as const
type EntityType = typeof ALLOWED_TYPES[number]

const TYPE_LABEL: Record<EntityType, string> = {
  instructor: 'Instructor',
  dj: 'DJ',
  media: 'Photographer / Videographer',
}

const COLLECTION: Record<EntityType, string> = {
  instructor: 'instructors',
  dj: 'djs',
  media: 'media',
}

// Escape all user-supplied values before putting them in HTML
function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { entityId, entityType, name, email, phone, eventType, eventDate, message } = body

    // --- Validate required fields ---
    if (!entityId || !entityType || !name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // --- Validate entity type against allowlist ---
    if (!ALLOWED_TYPES.includes(entityType as EntityType)) {
      return NextResponse.json({ error: 'Invalid entity type' }, { status: 400 })
    }

    // --- Validate email format ---
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }

    // --- Enforce length limits ---
    if (
      String(name).length > 120 ||
      String(email).length > 254 ||
      String(phone || '').length > 30 ||
      String(eventType || '').length > 80 ||
      String(eventDate || '').length > 20 ||
      String(message).length > 2000 ||
      String(entityId).length > 128
    ) {
      return NextResponse.json({ error: 'Input too long' }, { status: 400 })
    }

    // --- Verify entityId exists and fetch the real name from Firestore ---
    const db = getDb()
    const docRef = db.collection(COLLECTION[entityType as EntityType]).doc(String(entityId))
    const docSnap = await docRef.get()
    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 })
    }
    const entityData = docSnap.data() as { name?: string; status?: string }

    // Reject if the listing is not approved
    if (entityData.status && entityData.status !== 'approved') {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 })
    }

    const entityName = entityData.name ?? '(unknown)'

    // --- Save to Firestore ---
    await db.collection('enquiries').add({
      entityId: String(entityId),
      entityType: entityType as EntityType,
      entityName,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || '').trim(),
      eventType: String(eventType || '').trim(),
      eventDate: String(eventDate || '').trim(),
      message: String(message).trim(),
      status: 'new',
      createdAt: new Date().toISOString(),
    })

    // --- Send email notification (failure is non-blocking) ---
    const typeLabel = TYPE_LABEL[entityType as EntityType]
    const safeName = esc(String(name).trim())
    const safeEmail = esc(String(email).trim())
    const safePhone = esc(String(phone || '').trim())
    const safeEventType = esc(String(eventType || '').trim())
    const safeEventDate = esc(String(eventDate || '').trim())
    const safeMessage = esc(String(message).trim())
    const safeEntityName = esc(entityName)

    await resend.emails.send({
      from: 'Bachata Hub <onboarding@resend.dev>',
      to: 'bachata.au@gmail.com',
      replyTo: String(email).trim(),
      subject: `New booking enquiry for ${safeEntityName} (${typeLabel})`,
      html: `
        <h2 style="color:#4f46e5;font-family:sans-serif">New Booking Enquiry — Bachata Hub</h2>
        <table style="border-collapse:collapse;width:100%;max-width:560px;font-family:sans-serif;font-size:14px">
          <tr><td style="padding:6px 0;color:#6b7280;width:130px">For</td><td style="padding:6px 0"><strong>${safeEntityName}</strong> (${typeLabel})</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">From</td><td style="padding:6px 0"><strong>${safeName}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Email</td><td style="padding:6px 0"><a href="mailto:${safeEmail}" style="color:#4f46e5">${safeEmail}</a></td></tr>
          ${safePhone ? `<tr><td style="padding:6px 0;color:#6b7280">Phone</td><td style="padding:6px 0">${safePhone}</td></tr>` : ''}
          ${safeEventType ? `<tr><td style="padding:6px 0;color:#6b7280">Event type</td><td style="padding:6px 0">${safeEventType}</td></tr>` : ''}
          ${safeEventDate ? `<tr><td style="padding:6px 0;color:#6b7280">Event date</td><td style="padding:6px 0">${safeEventDate}</td></tr>` : ''}
        </table>
        <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb"/>
        <p style="font-family:sans-serif;font-size:14px;color:#374151;white-space:pre-line">${safeMessage}</p>
        <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb"/>
        <p style="font-family:sans-serif;font-size:12px;color:#9ca3af">You can reply directly to this email to respond to ${safeName}.</p>
      `,
    }).catch(() => {})

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function GET() {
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
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
