import { cleanIcon } from '@/lib/mealIcon'
import { randomInt, randomUUID } from 'crypto'
import { getStorage, withFileLock } from './storage'

/**
 * SolidRep social: friends by 6-character code, a feed of workouts / records / meals from you and
 * your friends, and a 7-day ranking. A person's id is their account id, taken from the session,
 * never from the request. Includes block and report, which App Store review requires for
 * user-generated content (display names and meal names).
 *
 * Stored as one JSON file. Only this server writes it (Cloud Run runs a single instance), so it is
 * cached in memory after the first read and every change is written under a file lock.
 */

const SOCIAL_FILE = 'social.json'
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_POSTS = 5000
const FEED_LIMIT = 40
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export type PostKind = 'workout' | 'achievement' | 'meal'

interface Person { code: string; displayName: string; since: string }
interface Post {
  id: string
  personId: string
  sourceId: string
  kind: PostKind
  summary: string
  createdAt: string
  calories: number
  protein: number
  workouts: number
  /** Meal posts: an SVG icon or a small JPEG data URI (see lib/mealIcon). */
  icon?: string
}
interface Report { id: string; by: string; personId: string; postId: string | null; reason: string; at: string }

interface SocialDB {
  people: Record<string, Person>
  /** Each friendship once, as [smaller id, larger id]. */
  friends: [string, string][]
  requests: { from: string; to: string; at: string }[]
  posts: Post[]
  blocks: { by: string; target: string }[]
  reports: Report[]
}

export interface SocialFriend { id: string; code: string; displayName: string }
export interface SocialPost { id: string; personId: string; displayName: string; kind: PostKind; summary: string; createdAt: string; mine: boolean; icon?: string }
export interface SocialRank { personId: string; displayName: string; calories: number; protein: number; workouts: number; you: boolean }
export interface SocialFeed {
  me: { id: string; code: string; displayName: string; since: string }
  friends: SocialFriend[]
  requests: SocialFriend[]
  sent: SocialFriend[]
  blocked: SocialFriend[]
  posts: SocialPost[]
  rank: SocialRank[]
}

export class SocialError extends Error {
  constructor(public code: 'badCode' | 'ownCode' | 'noSuchCode' | 'alreadyFriends' | 'alreadySent' | 'gone' | 'badInput') { super(code) }
}

let cache: SocialDB | null = null

async function load(): Promise<SocialDB> {
  if (cache) return cache
  const raw = await getStorage().read(SOCIAL_FILE)
  const parsed = raw ? (JSON.parse(raw) as Partial<SocialDB>) : {}
  cache = {
    people: parsed.people ?? {},
    friends: parsed.friends ?? [],
    requests: parsed.requests ?? [],
    posts: parsed.posts ?? [],
    blocks: parsed.blocks ?? [],
    reports: parsed.reports ?? [],
  }
  return cache
}

/** Run a change against a copy of the data and save it; the cache only updates if the write succeeds. */
async function mutate<T>(fn: (db: SocialDB) => T): Promise<T> {
  return withFileLock(SOCIAL_FILE, async () => {
    const db = structuredClone(await load())
    const result = fn(db)
    await getStorage().write(SOCIAL_FILE, JSON.stringify(db))
    cache = db
    return result
  })
}

/* ---- input cleaning ---- */

export function cleanName(value: unknown): string {
  // Drop control and bidi-override characters, collapse spaces, cap at 24.
  const name = typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24)
    : ''
  return name || 'Member'
}
export function cleanCode(value: unknown): string {
  return typeof value === 'string' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) : ''
}
function cleanText(value: unknown, max: number): string {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}
function cleanCount(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? Math.min(20000, Math.round(n)) : 0
}
const SOURCE_RE = /^(workout|record|meal):[A-Za-z0-9_-]{4,80}$/

/* ---- helpers ---- */

const pair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a])
const areFriends = (db: SocialDB, a: string, b: string) => {
  const [x, y] = pair(a, b)
  return db.friends.some(([p, q]) => p === x && q === y)
}
const friendIds = (db: SocialDB, id: string) =>
  db.friends.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
const blockedEither = (db: SocialDB, a: string, b: string) =>
  db.blocks.some(x => (x.by === a && x.target === b) || (x.by === b && x.target === a))
function unlink(db: SocialDB, a: string, b: string) {
  const [x, y] = pair(a, b)
  db.friends = db.friends.filter(([p, q]) => !(p === x && q === y))
  db.requests = db.requests.filter(r => !((r.from === a && r.to === b) || (r.from === b && r.to === a)))
}
function asFriend(db: SocialDB, id: string): SocialFriend | null {
  const p = db.people[id]
  return p ? { id, code: p.code, displayName: p.displayName } : null
}
function makeCode(db: SocialDB): string {
  const taken = new Set(Object.values(db.people).map(p => p.code))
  for (;;) {
    let code = ''
    for (let i = 0; i < 6; i++) code += CODE_CHARS[randomInt(CODE_CHARS.length)]
    if (!taken.has(code)) return code
  }
}

/* ---- operations ---- */

/**
 * Make sure the account has a social profile (and a friend code). `displayName` renames it;
 * `initialName` is only used when the profile is first created.
 */
export async function ensurePerson(userId: string, displayName?: string, initialName?: string): Promise<void> {
  const db = await load()
  const existing = db.people[userId]
  const name = displayName === undefined ? undefined : cleanName(displayName)
  if (existing && (name === undefined || existing.displayName === name)) return
  await mutate(d => {
    const p = d.people[userId]
    if (p) { if (name !== undefined) p.displayName = name; return }
    d.people[userId] = { code: makeCode(d), displayName: name ?? cleanName(initialName), since: new Date().toISOString() }
  })
}

export async function addFriend(userId: string, rawCode: unknown): Promise<'pending' | 'accepted'> {
  const code = cleanCode(rawCode)
  if (code.length !== 6) throw new SocialError('badCode')
  return mutate(db => {
    const me = db.people[userId]
    if (!me) throw new SocialError('gone')
    if (me.code === code) throw new SocialError('ownCode')
    const otherId = Object.keys(db.people).find(id => db.people[id].code === code)
    // Someone who blocked you looks the same as a code nobody uses.
    if (!otherId || blockedEither(db, userId, otherId)) throw new SocialError('noSuchCode')
    if (areFriends(db, userId, otherId)) throw new SocialError('alreadyFriends')
    if (db.requests.some(r => r.from === userId && r.to === otherId)) throw new SocialError('alreadySent')
    if (db.requests.some(r => r.from === otherId && r.to === userId)) {
      unlink(db, userId, otherId)
      db.friends.push(pair(userId, otherId))
      return 'accepted' as const
    }
    db.requests.push({ from: userId, to: otherId, at: new Date().toISOString() })
    return 'pending' as const
  })
}

export async function acceptFriend(userId: string, friendId: string): Promise<void> {
  await mutate(db => {
    if (!db.requests.some(r => r.from === friendId && r.to === userId) || !db.people[friendId]) throw new SocialError('gone')
    unlink(db, userId, friendId)
    db.friends.push(pair(userId, friendId))
  })
}

export async function declineFriend(userId: string, friendId: string): Promise<void> {
  await mutate(db => { db.requests = db.requests.filter(r => !(r.from === friendId && r.to === userId)) })
}

/** Remove a friend, or cancel a request you sent. */
export async function removeFriend(userId: string, friendId: string): Promise<void> {
  await mutate(db => unlink(db, userId, friendId))
}

export async function blockPerson(userId: string, targetId: string): Promise<void> {
  if (targetId === userId) throw new SocialError('badInput')
  await mutate(db => {
    unlink(db, userId, targetId)
    if (!db.blocks.some(b => b.by === userId && b.target === targetId)) db.blocks.push({ by: userId, target: targetId })
  })
}

export async function unblockPerson(userId: string, targetId: string): Promise<void> {
  await mutate(db => { db.blocks = db.blocks.filter(b => !(b.by === userId && b.target === targetId)) })
}

export async function reportContent(userId: string, personId: string, postId: string | null, reason: unknown): Promise<void> {
  await mutate(db => {
    if (!db.people[personId]) throw new SocialError('gone')
    db.reports.push({ id: randomUUID(), by: userId, personId, postId, reason: cleanText(reason, 300) || 'unspecified', at: new Date().toISOString() })
    if (db.reports.length > 2000) db.reports = db.reports.slice(-2000)
  })
  console.warn('social report', { by: userId, personId, postId })
}

export interface PublishItem { sourceId: string; kind: PostKind; summary: string; calories?: number; protein?: number; at?: string; icon?: string }

/** Add posts for workouts / records / meals. Each source id posts once; repeats are ignored. */
export async function publish(userId: string, items: unknown[]): Promise<number> {
  const clean: Post[] = []
  for (const raw of items.slice(0, 50)) {
    const item = raw as Partial<PublishItem>
    const kind = item?.kind === 'workout' || item?.kind === 'achievement' || item?.kind === 'meal' ? item.kind : null
    const sourceId = typeof item?.sourceId === 'string' && SOURCE_RE.test(item.sourceId) ? item.sourceId : ''
    const summary = cleanText(item?.summary, 140)
    if (!kind || !sourceId || !summary) continue
    const at = typeof item.at === 'string' && !Number.isNaN(Date.parse(item.at)) ? Math.min(Date.parse(item.at), Date.now()) : Date.now()
    clean.push({
      id: randomUUID(),
      personId: userId,
      sourceId,
      kind,
      summary,
      createdAt: new Date(at).toISOString(),
      calories: kind === 'meal' ? cleanCount(item.calories) : 0,
      protein: kind === 'meal' ? cleanCount(item.protein) : 0,
      workouts: kind === 'workout' ? 1 : 0,
      ...(kind === 'meal' && cleanIcon(item.icon) ? { icon: cleanIcon(item.icon) } : {}),
    })
  }
  if (!clean.length) return 0
  const db = await load()
  const known = new Set(db.posts.filter(p => p.personId === userId).map(p => p.sourceId))
  const fresh = clean.filter(p => !known.has(p.sourceId))
  if (!fresh.length) return 0
  await mutate(d => {
    const have = new Set(d.posts.filter(p => p.personId === userId).map(p => p.sourceId))
    d.posts.push(...fresh.filter(p => !have.has(p.sourceId)))
    if (d.posts.length > MAX_POSTS) {
      d.posts.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      d.posts = d.posts.slice(-MAX_POSTS)
    }
  })
  return fresh.length
}

export async function deletePost(userId: string, postId: string): Promise<void> {
  await mutate(db => { db.posts = db.posts.filter(p => !(p.id === postId && p.personId === userId)) })
}

/** Remove everything for an account (used when the account is deleted). */
export async function removePerson(userId: string): Promise<void> {
  const db = await load()
  if (!db.people[userId] && !db.posts.some(p => p.personId === userId)) return
  await mutate(d => {
    delete d.people[userId]
    d.friends = d.friends.filter(([a, b]) => a !== userId && b !== userId)
    d.requests = d.requests.filter(r => r.from !== userId && r.to !== userId)
    d.posts = d.posts.filter(p => p.personId !== userId)
    d.blocks = d.blocks.filter(b => b.by !== userId && b.target !== userId)
  })
}

export async function loadFeed(userId: string): Promise<SocialFeed> {
  const db = await load()
  const me = db.people[userId]
  if (!me) throw new SocialError('gone')
  const friends = friendIds(db, userId)
  const visible = new Set([userId, ...friends])
  const name = (id: string) => db.people[id]?.displayName ?? 'Member'
  const byName = (a: SocialFriend, b: SocialFriend) => a.displayName.localeCompare(b.displayName)
  const list = (ids: string[]) => ids.map(id => asFriend(db, id)).filter((f): f is SocialFriend => !!f)

  const posts = db.posts
    .filter(p => visible.has(p.personId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, FEED_LIMIT)
    .map(p => ({ id: p.id, personId: p.personId, displayName: name(p.personId), kind: p.kind, summary: p.summary, createdAt: p.createdAt, mine: p.personId === userId, ...(p.icon ? { icon: p.icon } : {}) }))

  const since = Date.now() - WEEK_MS
  const rank = [...visible].map(id => {
    const recent = db.posts.filter(p => p.personId === id && Date.parse(p.createdAt) >= since)
    return {
      personId: id,
      displayName: name(id),
      calories: recent.reduce((s, p) => s + p.calories, 0),
      protein: recent.reduce((s, p) => s + p.protein, 0),
      workouts: recent.reduce((s, p) => s + p.workouts, 0),
      you: id === userId,
    }
  })

  return {
    me: { id: userId, code: me.code, displayName: me.displayName, since: me.since },
    friends: list(friends).sort(byName),
    requests: list(db.requests.filter(r => r.to === userId && !blockedEither(db, userId, r.from)).map(r => r.from)),
    sent: list(db.requests.filter(r => r.from === userId).map(r => r.to)),
    blocked: list(db.blocks.filter(b => b.by === userId).map(b => b.target)).sort(byName),
    posts,
    rank,
  }
}
