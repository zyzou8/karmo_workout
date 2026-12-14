import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { API_BASE_URL } from '../api'
import { startUserSync, stopUserSync } from '../userSync'

/**
 * Accounts for the phone app, using the web app's /api/auth/* routes. The session is the
 * server's karmo_session cookie, which iOS/Android keep in the native cookie store for us.
 */
export interface AuthUser { id: string; username: string; displayName: string; createdAtISO: string }

/** loading → checking the session; syncing → signed in, loading the account's data; ready → usable. */
export type AuthStatus = 'loading' | 'signedOut' | 'syncing' | 'ready' | 'error'

interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  login: (username: string, password: string) => Promise<string | null>
  register: (username: string, password: string, displayName: string) => Promise<string | null>
  logout: () => Promise<void>
  /** Permanently delete the account and its data. Returns an error code, or null on success. */
  deleteAccount: (password: string) => Promise<string | null>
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
    logout: async () => {
      await stopUserSync()
      await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {})
      setUser(null)
      setStatus('signedOut')
    },
    deleteAccount: async password => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ password }),
        })
        if (!res.ok) return (await res.json().catch(() => ({}))).error || 'server'
      } catch {
        return 'network'
      }
      await stopUserSync(true)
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
