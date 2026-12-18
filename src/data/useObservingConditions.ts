import { useEffect, useState } from 'react'
import type { Observer } from '../types'
import { formatConditionsLine, type ObservingConditions } from './observingConditions'
import { proxyUrl } from './proxyBase'

const POLL_MS = 15 * 60_000

export function useObservingConditions(observer: Observer | null, live: boolean) {
  const [conditions, setConditions] = useState<ObservingConditions | null>(null)
  const [line, setLine] = useState<string | null>(null)

  useEffect(() => {
    if (!observer || !live) {
      setConditions(null)
      setLine(null)
      return
    }

    let cancelled = false

    const run = async () => {
      if (document.visibilityState === 'hidden') return
      const url = proxyUrl('/conditions', {
        lat: observer.lat.toFixed(4),
        lon: observer.lon.toFixed(4),
      })
      if (!url) return
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const data = (await res.json()) as ObservingConditions
        if (cancelled) return
        setConditions(data)
        setLine(formatConditionsLine(data))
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

  return { conditions, conditionsLine: line }
}