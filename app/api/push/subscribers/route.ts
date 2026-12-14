import { NextResponse } from 'next/server'
import { getDb } from '@/lib/firebase-admin'
import { cookies } from 'next/headers'
import { verifyAdminSession } from '@/lib/admin-session'

export const dynamic = 'force-dynamic'

export async function GET() {
  const cookieStore = cookies()
  const adminSession = cookieStore.get('admin_session')
  if (!await verifyAdminSession(adminSession?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const db = getDb()
    const snapshot = await db.collection('pushSubscriptions').get()
    return NextResponse.json({ count: snapshot.size })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch subscribers' }, { status: 500 })
  }
}
