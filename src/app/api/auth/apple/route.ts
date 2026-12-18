import { NextResponse } from 'next/server'
import { findOrCreateAppleUser, toPublicUser } from '@/lib/server/users'
import { startSession } from '@/lib/server/session'
import { verifyAppleToken } from '@/lib/server/apple'

export const runtime = 'nodejs'

/**
 * Sign in with Apple. Body: { identityToken, displayName? }.
 * Apple only sends the person's name on the very first sign-in, so the app passes it along.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { identityToken?: unknown; displayName?: unknown } | null
  if (typeof body?.identityToken !== 'string' || !body.identityToken) {
    return NextResponse.json({ error: 'invalidCredentials' }, { status: 400 })
  }
  let sub: string
  try {
    sub = (await verifyAppleToken(body.identityToken)).sub
  } catch (e) {
    console.warn('apple token rejected', (e as Error).message)
    return NextResponse.json({ error: 'invalidCredentials' }, { status: 401 })
  }
  try {
    const user = await findOrCreateAppleUser(sub, typeof body.displayName === 'string' ? body.displayName : '')
    await startSession(user.id)
    return NextResponse.json({ user: toPublicUser(user) })
  } catch (e) {
    console.error('apple sign-in failed', e)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
