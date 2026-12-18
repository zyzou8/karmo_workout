import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/server/session'
import {
  SocialError, acceptFriend, addFriend, blockPerson, declineFriend, deletePost, ensurePerson,
  loadFeed, publish, removeFriend, reportContent, unblockPerson,
} from '@/lib/server/social'

export const runtime = 'nodejs'

const ID_RE = /^[0-9a-f-]{36}$/i
const id = (v: unknown) => (typeof v === 'string' && ID_RE.test(v) ? v : '')

/** Your code, friends, requests, feed and 7-day ranking. Creates your social profile on first use. */
export async function GET() {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    await ensurePerson(user.id, undefined, user.displayName)
    return NextResponse.json(await loadFeed(user.id), { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error('social load failed', e)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}

/**
 * One endpoint for every change. Body: { action, ... }
 *  profile {displayName} · add {code} · accept|decline|remove|block|unblock {personId}
 *  publish {items} · deletePost {postId} · report {personId, postId?, reason}
 * Returns the updated feed (plus `status` for add).
 */
export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body.action !== 'string') return NextResponse.json({ error: 'badInput' }, { status: 400 })
  try {
    await ensurePerson(user.id, undefined, user.displayName)
    let status: string | undefined
    const personId = id(body.personId)
    const needPerson = () => { if (!personId) throw new SocialError('badInput') }
    switch (body.action) {
      case 'profile': await ensurePerson(user.id, String(body.displayName ?? '')); break
      case 'add': status = await addFriend(user.id, body.code); break
      case 'accept': needPerson(); await acceptFriend(user.id, personId); break
      case 'decline': needPerson(); await declineFriend(user.id, personId); break
      case 'remove': needPerson(); await removeFriend(user.id, personId); break
      case 'block': needPerson(); await blockPerson(user.id, personId); break
      case 'unblock': needPerson(); await unblockPerson(user.id, personId); break
      case 'publish': await publish(user.id, Array.isArray(body.items) ? body.items : []); break
      case 'deletePost': if (!id(body.postId)) throw new SocialError('badInput'); await deletePost(user.id, id(body.postId)); break
      case 'report': needPerson(); await reportContent(user.id, personId, id(body.postId) || null, body.reason); break
      default: throw new SocialError('badInput')
    }
    return NextResponse.json({ ...(await loadFeed(user.id)), status })
  } catch (e) {
    if (e instanceof SocialError) return NextResponse.json({ error: e.code }, { status: 400 })
    console.error('social action failed', e)
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
