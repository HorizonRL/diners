import { useEffect, useState } from 'react'

/** useState that survives reloads (sessionStorage by default). */
export function usePersistent<T>(key: string, initial: T | (() => T), storage: Storage = sessionStorage) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = storage.getItem(key)
      if (raw != null) return JSON.parse(raw) as T
    } catch { /* ignore */ }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })
  useEffect(() => {
    try { storage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ }
  }, [key, v, storage])
  return [v, setV] as const
}
