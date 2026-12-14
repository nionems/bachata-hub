import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/firebase-admin'
import { Timestamp } from 'firebase-admin/firestore'
import { verifyAdminSession } from '@/lib/admin-session'

export const dynamic = 'force-dynamic'

function toDateStr(value: any): string {
  if (!value) return ''
  if (value instanceof Timestamp) return value.toDate().toISOString().slice(0, 10)
  if (typeof value === 'string') return value.slice(0, 10)
  if (value?.seconds) return new Date(value.seconds * 1000).toISOString().slice(0, 10)
  return ''
}

export async function POST() {
  const adminSession = cookies().get('admin_session')
  if (!await verifyAdminSession(adminSession?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const todayStr = new Date().toISOString().slice(0, 10)
  const nowIso = new Date().toISOString()

  const snap = await db.collection('festivals').where('published', '==', true).get()

  const expired = snap.docs.filter(doc => {
    const d = doc.data()
    const end = toDateStr(d.endDate) || toDateStr(d.startDate)
    return end && end < todayStr
  })

  await Promise.allSettled(
    expired.map(doc =>
      doc.ref.update({
        published: false,
        unpublishedAt: nowIso,
        unpublishReason: 'Auto-unpublished: festival end date passed',
      })
    )
  )

  return NextResponse.json({
    unpublished: expired.length,
    names: expired.map(d => d.data().name),
  })
}
