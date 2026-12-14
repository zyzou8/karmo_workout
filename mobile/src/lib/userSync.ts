import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState } from 'react-native'
import { API_BASE_URL } from './api'

/**
 * Keeps the app's karmo_* AsyncStorage keys in sync with the signed-in account's server copy
 * (/api/user-data, the same store the web app uses), so web and phone share one profile.
 * Screens keep reading and writing AsyncStorage as before; writes to synced keys are detected
 * here and pushed (debounced).
 */

/** Device-level preferences: never synced and never cleared on logout. */
const DEVICE_KEYS = new Set(['karmo_theme', 'karmo_locale'])
/** Bookkeeping keys for the sync itself. */
const OWNER_KEY = 'karmo__owner'
const DIRTY_KEY = 'karmo__dirty'

const PUSH_DELAY_MS = 1500

const isSyncedKey = (key: string) => key.startsWith('karmo_') && !key.startsWith('karmo__') && !DEVICE_KEYS.has(key)

let activeUserId: string | null = null
let pushTimer: ReturnType<typeof setTimeout> | null = null
let patched = false
let suppress = 0

// Original AsyncStorage methods, captured before patching.
const orig = {
  setItem: AsyncStorage.setItem.bind(AsyncStorage),
  removeItem: AsyncStorage.removeItem.bind(AsyncStorage),
  multiSet: AsyncStorage.multiSet.bind(AsyncStorage),
  multiRemove: AsyncStorage.multiRemove.bind(AsyncStorage),
}

async function syncedKeys(): Promise<string[]> {
  return (await AsyncStorage.getAllKeys()).filter(isSyncedKey)
}

async function collectItems(): Promise<Record<string, string>> {
  const pairs = await AsyncStorage.multiGet(await syncedKeys())
  const items: Record<string, string> = {}
  for (const [k, v] of pairs) if (v != null) items[k] = v
  return items
}

async function clearSyncedKeys() {
  const keys = await syncedKeys()
  if (keys.length) await orig.multiRemove(keys)
}

async function push(): Promise<boolean> {
  if (!activeUserId) return true
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  try {
    const res = await fetch(`${API_BASE_URL}/api/user-data`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ items: await collectItems() }),
    })
    if (res.ok) await orig.removeItem(DIRTY_KEY)
    return res.ok
  } catch {
    return false // stays dirty; retried on the next change or next sign-in
  }
}

function schedulePush() {
  if (!activeUserId || suppress > 0) return
  void orig.setItem(DIRTY_KEY, '1')
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => { void push() }, PUSH_DELAY_MS)
}

function patchStorage() {
  if (patched) return
  patched = true
  const s = AsyncStorage as unknown as Record<string, unknown>
  s.setItem = async (key: string, value: string, cb?: (e?: Error | null) => void) => {
    await orig.setItem(key, value, cb)
    if (isSyncedKey(key)) schedulePush()
  }
  s.removeItem = async (key: string, cb?: (e?: Error | null) => void) => {
    await orig.removeItem(key, cb)
    if (isSyncedKey(key)) schedulePush()
  }
  s.multiSet = async (pairs: [string, string][], cb?: (e?: readonly (Error | null)[] | null) => void) => {
    await orig.multiSet(pairs, cb)
    if (pairs.some(([k]) => isSyncedKey(k))) schedulePush()
  }
  s.multiRemove = async (keys: string[], cb?: (e?: readonly (Error | null)[] | null) => void) => {
    await orig.multiRemove(keys, cb)
    if (keys.some(isSyncedKey)) schedulePush()
  }
  // Flush when the app goes to the background.
  AppState.addEventListener('change', state => {
    if (state !== 'active' && activeUserId) {
      void AsyncStorage.getItem(DIRTY_KEY).then(d => { if (d) void push() })
    }
  })
}

/**
 * Load the account's data into AsyncStorage and start syncing.
 * - Unsynced local edits by this same account are pushed (local wins).
 * - Data on the phone from before accounts existed is claimed by the first account
 *   that signs in with an empty server copy.
 * - Otherwise the server copy replaces what is on the phone.
 */
export async function startUserSync(userId: string): Promise<void> {
  patchStorage()
  const res = await fetch(`${API_BASE_URL}/api/user-data`, { credentials: 'include', headers: { 'Cache-Control': 'no-store' } })
  if (!res.ok) throw new Error(`failed to load user data (${res.status})`)
  const server: { updatedAtISO: string | null; items: Record<string, string> } = await res.json()

  const owner = await AsyncStorage.getItem(OWNER_KEY)
  const dirty = (await AsyncStorage.getItem(DIRTY_KEY)) === '1'
  const serverEmpty = !server.updatedAtISO
  const hasLocal = (await syncedKeys()).length > 0

  activeUserId = userId
  const keepLocal = (owner === userId && dirty) || (owner === null && serverEmpty && hasLocal)

  if (keepLocal) {
    await orig.setItem(OWNER_KEY, userId)
    await push()
    return
  }

  suppress++
  try {
    await clearSyncedKeys()
    const pairs = Object.entries(server.items).filter(([k]) => isSyncedKey(k)) as [string, string][]
    if (pairs.length) await orig.multiSet(pairs)
  } finally {
    suppress--
  }
  await orig.setItem(OWNER_KEY, userId)
  await orig.removeItem(DIRTY_KEY)
}

/** Flush pending changes (unless the account was deleted), then remove this account's data from the phone. */
export async function stopUserSync(discard = false): Promise<void> {
  if (!discard && activeUserId && (await AsyncStorage.getItem(DIRTY_KEY))) await push()
  activeUserId = null
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  await clearSyncedKeys()
  await orig.multiRemove([OWNER_KEY, DIRTY_KEY])
}
