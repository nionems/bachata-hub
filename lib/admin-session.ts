import { getDb } from './firebase-admin'

const SESSION_DOC = 'admin/session'

export async function createAdminSession(): Promise<string> {
  const token = crypto.randomUUID()
  const db = getDb()
  await db.doc(SESSION_DOC).set({ token, createdAt: Date.now() })
  return token
}

export async function verifyAdminSession(cookieValue: string | undefined): Promise<boolean> {
  if (!cookieValue) return false
  try {
    const db = getDb()
    const doc = await db.doc(SESSION_DOC).get()
    if (!doc.exists) return false
    return doc.data()?.token === cookieValue
  } catch {
    return false
  }
}

export async function clearAdminSession(): Promise<void> {
  try {
    const db = getDb()
    await db.doc(SESSION_DOC).delete()
  } catch {}
}
