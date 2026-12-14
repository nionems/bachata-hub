import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/firebase-admin'
import { verifyAdminSession } from '@/lib/admin-session'

export async function GET() {
  const adminSession = cookies().get('admin_session')
  if (!await verifyAdminSession(adminSession?.value)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const db = getDb()
    
    const snapshot = await db.collection('community_members').get()
    const members = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    console.log(`Found ${members.length} community members`)
    
    return NextResponse.json({
      success: true,
      count: members.length,
      members: members
    })
  } catch (error) {
    console.error('Error fetching community members:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
} 