import { NextResponse } from 'next/server'
import { clearAdminSession } from '@/lib/admin-session'

export async function POST() {
  await clearAdminSession()

  const response = NextResponse.json({ success: true })
  response.cookies.set('admin_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  })

  return response
} 