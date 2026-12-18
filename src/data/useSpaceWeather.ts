import { useEffect, useState } from 'react'
import { proxyUrl } from './proxyBase'
import type { SpaceWeather } from './spaceWeather'

const POLL_MS = 30 * 60_000

export function useSpaceWeather(live: boolean) {
  const [weather, setWeather] = useState<SpaceWeather | null>(null)

  useEffect(() => {
    if (!live) {
      setWeather(null)
      return
    }

    let cancelled = false

    const run = async () => {
      if (document.visibilityState === 'hidden') return
      const url = proxyUrl('/space-weather')
      if (!url) return
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const data = (await res.json()) as SpaceWeather
        if (!cancelled) setWeather(data)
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
  }, [live])

  return weather
}