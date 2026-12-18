import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as AppleAuthentication from 'expo-apple-authentication'
import { API_BASE_URL } from '../api'
import { startUserSync, stopUserSync } from '../userSync'
import { useFormory } from '../../formory/formory-store'

/** The app's data store follows the account: load it after sync, wipe it after sign-out. */
async function loadStore() { await useFormory.persist.rehydrate() }
function clearStore() { useFormory.getState().resetDevice() }

/**
 * Accounts for the phone app, using the web app's /api/auth/* routes. The session is the
 * server's karmo_session cookie, which iOS/Android keep in the native cookie store for us.
 */
export interface AuthUser { id: string; username: string; displayName: string; createdAtISO: string; apple?: boolean; hasPassword?: boolean }

/** Ask iOS for a fresh Sign in with Apple identity token. Returns null if the person cancels. */
async function appleIdentity(): Promise<{ identityToken: string; displayName: string } | null> {
  try {
    const cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    })
    if (!cred.identityToken) throw new Error('no identity token')
    const n = cred.fullName
    const displayName = [n?.givenName, n?.familyName].filter(Boolean).join(' ')
    return { identityToken: cred.identityToken, displayName }
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null
    throw e
  }
}

/** loading → checking the session; syncing → signed in, loading the account's data; ready → usable. */
export type AuthStatus = 'loading' | 'signedOut' | 'syncing' | 'ready' | 'error'

interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  login: (username: string, password: string) => Promise<string | null>
  register: (username: string, password: string, displayName: string) => Promise<string | null>
  /** Sign in (or create an account) with Apple. Returns an error code, 'canceled', or null on success. */
  signInWithApple: () => Promise<string | null>
  logout: () => Promise<void>
  /**
   * Permanently delete the account and its data. Password accounts pass the password; Apple-only
   * accounts pass null and confirm with a fresh Apple sign-in. Returns an error code, 'canceled', or null.
   */
  deleteAccount: (password: string | null) => Promise<string | null>
  retry: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  const enter = useCallback(async (u: AuthUser) => {
    setUser(u)
    setStatus('syncing')
    try {
      await startUserSync(u.id)
      await loadStore()
      setStatus('ready')
    } catch (e) {
      console.warn('karmo: user data sync failed', e)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, { credentials: 'include', headers: { 'Cache-Control': 'no-store' } })
        if (!res.ok) throw new Error(String(res.status))
        const { user: u } = await res.json()
        if (cancelled) return
        if (u) await enter(u)
        else setStatus('signedOut')
      } catch (e) {
        console.warn('karmo: session check failed', e)
        if (!cancelled) setStatus('error')
      }
    })()
    return () => { cancelled = true }
  }, [enter, attempt])

  const submit = useCallback(async (path: string, body: object): Promise<string | null> => {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) return json.error || 'server'
      await enter(json.user)
      return null
    } catch {
      return 'network'
    }
  }, [enter])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    status,
    login: (username, password) => submit('/api/auth/login', { username: username.trim(), password }),
    register: (username, password, displayName) => submit('/api/auth/register', { username: username.trim(), password, displayName }),
    signInWithApple: async () => {
      let identity
      try {
        identity = await appleIdentity()
      } catch {
        return 'appleFailed'
      }
      if (!identity) return 'canceled'
      return submit('/api/auth/apple', identity)
    },
    logout: async () => {
      await stopUserSync()
      clearStore()
      await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {})
      setUser(null)
      setStatus('signedOut')
    },
    deleteAccount: async password => {
      let body: object
      if (password === null) {
        try {
          const identity = await appleIdentity()
          if (!identity) return 'canceled'
          body = { identityToken: identity.identityToken }
        } catch {
          return 'appleFailed'
        }
      } else {
        body = { password }
      }
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(body),
        })
        if (!res.ok) return (await res.json().catch(() => ({}))).error || 'server'
      } catch {
        return 'network'
      }
      await stopUserSync(true)
      clearStore()
      setUser(null)
      setStatus('signedOut')
      return null
    },
    retry: () => { setStatus('loading'); setAttempt(a => a + 1) },
  }), [user, status, submit])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
