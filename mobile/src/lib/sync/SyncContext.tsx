import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { CloudStatus, deleteAllData, getCloudStatus, onCloudStatus, startCloudSync } from './cloudSync'

interface SyncContextValue {
  /** false until the iCloud copy has been loaded (or skipped), so screens read the right data. */
  ready: boolean
  cloud: CloudStatus
  /** Bumped after "delete all data" so the app restarts its onboarding. */
  generation: number
  deleteEverything: () => Promise<void>
}

const SyncContext = createContext<SyncContextValue | null>(null)

export function SyncProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [cloud, setCloud] = useState<CloudStatus>(getCloudStatus())
  const [generation, setGeneration] = useState(0)

  useEffect(() => {
    const off = onCloudStatus(setCloud)
    startCloudSync().finally(() => setReady(true))
    return off
  }, [])

  const deleteEverything = useCallback(async () => {
    await deleteAllData()
    setGeneration(g => g + 1)
  }, [])

  return <SyncContext.Provider value={{ ready, cloud, generation, deleteEverything }}>{children}</SyncContext.Provider>
}

export function useSync(): SyncContextValue {
  const ctx = useContext(SyncContext)
  if (!ctx) throw new Error('useSync must be used inside SyncProvider')
  return ctx
}
