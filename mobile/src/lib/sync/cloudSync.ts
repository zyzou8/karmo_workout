import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState } from 'react-native'
import { KarmoICloud } from '../../../modules/karmo-icloud'

/**
 * Keeps the app's karmo_* AsyncStorage keys backed up in the user's private iCloud.
 * Screens keep reading and writing AsyncStorage as before; writes to synced keys are
 * detected here and saved to iCloud (debounced). With no iCloud (signed out, Expo Go,
 * Android) everything simply stays on the phone.
 */

/** Device-level preferences: never synced. */
const DEVICE_KEYS = new Set(['karmo_theme', 'karmo_locale'])
/** Bookkeeping keys for the sync itself. */
const DIRTY_KEY = 'karmo__dirty'
const SYNCED_ONCE_KEY = 'karmo__icloud_synced'

const PUSH_DELAY_MS = 2000
const LOAD_TIMEOUT_MS = 10000

export type CloudStatus = 'unsupported' | 'noAccount' | 'synced' | 'offline'

const isSyncedKey = (key: string) => key.startsWith('karmo_') && !key.startsWith('karmo__') && !DEVICE_KEYS.has(key)

let enabled = false // true once the iCloud copy has been loaded (or confirmed empty)
let pushTimer: ReturnType<typeof setTimeout> | null = null
let patched = false
let suppress = 0
let listeners: ((s: CloudStatus) => void)[] = []
let status: CloudStatus = 'unsupported'

function setStatus(s: CloudStatus) {
  status = s
  listeners.forEach(l => l(s))
}
export const getCloudStatus = () => status
export function onCloudStatus(l: (s: CloudStatus) => void) {
  listeners.push(l)
  return () => { listeners = listeners.filter(x => x !== l) }
}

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

async function push(): Promise<boolean> {
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  if (!enabled || !KarmoICloud) return false
  try {
    await KarmoICloud.save(JSON.stringify({ version: 1, updatedAtISO: new Date().toISOString(), items: await collectItems() }))
    await orig.removeItem(DIRTY_KEY)
    setStatus('synced')
    return true
  } catch (e) {
    console.warn('karmo: iCloud save failed', e)
    setStatus('offline')
    return false // stays dirty; retried on the next change or when the app comes back
  }
}

function schedulePush() {
  if (suppress > 0) return
  void orig.setItem(DIRTY_KEY, '1')
  if (!enabled) return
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
  AppState.addEventListener('change', state => {
    if (state !== 'active') {
      // Flush before the app is suspended.
      void AsyncStorage.getItem(DIRTY_KEY).then(d => { if (d && enabled) void push() })
    } else if (!enabled && KarmoICloud) {
      // Coming back: try again if iCloud wasn't reachable at launch.
      void startCloudSync()
    }
  })
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms)
    p.then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
  })
}

/**
 * Load the iCloud copy and start backing up. Resolves once the phone has the right data
 * (never rejects; on failure the app keeps working from what is on the phone).
 * - Unsynced edits made on this phone after it has synced before → kept and saved (phone wins).
 * - First sync on this phone and iCloud already has data (new or reinstalled phone) → iCloud wins.
 * - iCloud empty → what is on the phone is saved.
 */
export async function startCloudSync(): Promise<CloudStatus> {
  patchStorage()
  if (!KarmoICloud) { setStatus('unsupported'); return status }

  try {
    const account = await withTimeout(KarmoICloud.accountStatus(), LOAD_TIMEOUT_MS)
    if (account !== 'available') { setStatus('noAccount'); return status }

    const raw = await withTimeout(KarmoICloud.load(), LOAD_TIMEOUT_MS)
    const cloud: Record<string, string> | null = raw ? (JSON.parse(raw).items ?? {}) : null
    const dirty = (await AsyncStorage.getItem(DIRTY_KEY)) === '1'
    const syncedBefore = (await AsyncStorage.getItem(SYNCED_ONCE_KEY)) === '1'
    const hasLocal = (await syncedKeys()).length > 0

    enabled = true
    await orig.setItem(SYNCED_ONCE_KEY, '1')

    if (!cloud || (dirty && syncedBefore)) {
      if (hasLocal) await push()
      else setStatus('synced')
      return status
    }

    suppress++
    try {
      const keys = await syncedKeys()
      if (keys.length) await orig.multiRemove(keys)
      const pairs = Object.entries(cloud).filter(([k]) => isSyncedKey(k)) as [string, string][]
      if (pairs.length) await orig.multiSet(pairs)
    } finally {
      suppress--
    }
    await orig.removeItem(DIRTY_KEY)
    setStatus('synced')
  } catch (e) {
    console.warn('karmo: iCloud load failed', e)
    setStatus('offline')
  }
  return status
}

/** Delete all of this app's data from the phone and from iCloud. */
export async function deleteAllData(): Promise<void> {
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  // Throws if iCloud can't be reached, so the person knows the iCloud copy wasn't deleted.
  if (KarmoICloud && (await KarmoICloud.accountStatus()) === 'available') await KarmoICloud.remove()
  const keys = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith('karmo_') && !DEVICE_KEYS.has(k) && k !== SYNCED_ONCE_KEY)
  suppress++
  try {
    if (keys.length) await orig.multiRemove(keys)
  } finally {
    suppress--
  }
}
