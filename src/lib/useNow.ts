import { useEffect, useState } from 'react'

/** The current time, refreshed when the app comes back to the front and every 10 minutes, so an app left open doesn't go stale. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') setNow(Date.now()) }
    const id = setInterval(tick, 10 * 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return now
}
