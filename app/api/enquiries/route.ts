import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const TYPE_LABEL: Record<string, string> = {
  instructor: 'Instructor',
  dj: 'DJ',
  media: 'Photographer / Videographer',
}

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

    // Send email notification
    const typeLabel = TYPE_LABEL[entityType] ?? entityType
    await resend.emails.send({
      from: 'Bachata Hub <onboarding@resend.dev>',
      to: 'bachata.au@gmail.com',
      replyTo: email,
      subject: `New booking enquiry for ${entityName} (${typeLabel})`,
      html: `
        <h2 style="color:#4f46e5">New Booking Enquiry — Bachata Hub</h2>
        <table style="border-collapse:collapse;width:100%;max-width:560px;font-family:sans-serif;font-size:14px">
          <tr><td style="padding:6px 0;color:#6b7280;width:130px">For</td><td style="padding:6px 0"><strong>${entityName}</strong> (${typeLabel})</td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">From</td><td style="padding:6px 0"><strong>${name}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#6b7280">Email</td><td style="padding:6px 0"><a href="mailto:${email}" style="color:#4f46e5">${email}</a></td></tr>
          ${phone ? `<tr><td style="padding:6px 0;color:#6b7280">Phone</td><td style="padding:6px 0">${phone}</td></tr>` : ''}
          ${eventType ? `<tr><td style="padding:6px 0;color:#6b7280">Event type</td><td style="padding:6px 0">${eventType}</td></tr>` : ''}
          ${eventDate ? `<tr><td style="padding:6px 0;color:#6b7280">Event date</td><td style="padding:6px 0">${eventDate}</td></tr>` : ''}
        </table>
        <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb"/>
        <p style="font-family:sans-serif;font-size:14px;color:#374151;white-space:pre-line">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
        <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb"/>
        <p style="font-family:sans-serif;font-size:12px;color:#9ca3af">You can reply directly to this email to respond to ${name}.</p>
      `,
    }).catch(() => {
      // Email failure should not block the success response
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
