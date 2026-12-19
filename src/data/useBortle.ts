import { useEffect, useState } from 'react'
import type { Observer } from '../types'
import { proxyUrl } from './proxyBase'

const POLL_MS = 24 * 60 * 60_000

export function useBortle(observer: Observer | null, live: boolean) {
  const [bortle, setBortle] = useState<number | null>(null)

  useEffect(() => {
    if (!observer || !live) {
      setBortle(null)
      return
    }
    let cancelled = false

    const run = async () => {
      const url = proxyUrl('/sky-brightness', {
        lat: observer.lat.toFixed(4),
        lon: observer.lon.toFixed(4),
      })
      if (!url) return
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const data = (await res.json()) as { bortle?: number }
        if (!cancelled && typeof data.bortle === 'number') setBortle(data.bortle)
      } catch {
        // ignore
      }
    }

    void run()
    const id = window.setInterval(() => void run(), POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [observer?.lat, observer?.lon, live])

  return bortle
}