import { NextResponse } from 'next/server'
import { AuthError, deleteUser } from '@/lib/server/users'
import { currentUser, endSession } from '@/lib/server/session'
import { verifyAppleToken } from '@/lib/server/apple'
import { removePerson } from '@/lib/server/social'

export const runtime = 'nodejs'

/**
 * Permanently delete the signed-in account, its data and its social profile.
 * Body: { password } or, for Sign in with Apple accounts, { identityToken } from a fresh Apple sign-in.
 */
export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    const { password, identityToken } = await req.json().catch(() => ({}))
    let proof: { password?: string; appleSub?: string }
    if (typeof identityToken === 'string' && identityToken) {
      try {
        proof = { appleSub: (await verifyAppleToken(identityToken)).sub }
      } catch {
        return NextResponse.json({ error: 'invalidCredentials' }, { status: 401 })
      }
    } else if (typeof password === 'string' && password) {
      proof = { password }
    } else {
      return NextResponse.json({ error: 'invalidCredentials' }, { status: 400 })
    }
    await deleteUser(user.id, proof)
    await removePerson(user.id)
    await endSession()
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.code }, { status: 401 })
    console.error('account deletion failed', e)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
