import { useCallback, useEffect, useState } from 'react'
import { estimateStorageUsage } from '../services/localDB'
import type { StorageUsage } from '../types/localTrack'

function useStorageUsage() {
  const [storageUsage, setStorageUsage] = useState<StorageUsage | null>(null)
  const [storageError, setStorageError] = useState<string | null>(null)

  const refreshStorageUsage = useCallback(async () => {
    try {
      setStorageUsage(await estimateStorageUsage())
      setStorageError(null)
    } catch (error) {
      setStorageError(
        error instanceof Error ? error.message : 'Penggunaan penyimpanan tidak dapat dibaca.',
      )
    }
  }, [])

  useEffect(() => {
    let active = true
    estimateStorageUsage()
      .then((usage) => {
        if (active) setStorageUsage(usage)
      })
      .catch((error: unknown) => {
        if (!active) return
        setStorageError(
          error instanceof Error ? error.message : 'Penggunaan penyimpanan tidak dapat dibaca.',
        )
      })
    return () => {
      active = false
    }
  }, [])

  return { storageUsage, storageError, refreshStorageUsage }
}

export default useStorageUsage
