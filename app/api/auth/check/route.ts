import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyAdminSession } from '@/lib/admin-session'

export const dynamic = 'force-dynamic'

export async function GET() {
  const cookieStore = cookies()
  const adminSession = cookieStore.get('admin_session')

  if (!await verifyAdminSession(adminSession?.value)) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  return NextResponse.json({ authenticated: true })
} 