import { NextResponse } from 'next/server'
import { AuthError, deleteUser } from '@/lib/server/users'
import { currentUser, endSession } from '@/lib/server/session'

export const runtime = 'nodejs'

/** Permanently delete the signed-in account and its data. Body: { password }. */
export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    const { password } = await req.json().catch(() => ({}))
    if (typeof password !== 'string' || !password) return NextResponse.json({ error: 'invalidCredentials' }, { status: 400 })
    await deleteUser(user.id, password)
    await endSession()
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.code }, { status: 401 })
    console.error('account deletion failed', e)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
