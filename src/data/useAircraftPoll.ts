import { useEffect, useRef, useState } from 'react'
import type { AircraftState, Observer } from '../types'
import { fetchAircraft, type AircraftFeedStatus } from './aircraft'

const POLL_MS = 12_000
const POLL_BACKOFF_MS = 60_000

function hexFromAircraftId(id: string | null): string | null {
  if (!id?.startsWith('ac-')) return null
  return id.slice(3)
}

export function useAircraftPoll(
  observer: Observer | null,
  live: boolean,
  pinAircraftIds: string[] = [],
) {
  const [aircraft, setAircraft] = useState<AircraftState[]>([])
  const [status, setStatus] = useState<AircraftFeedStatus>('idle')
  const [message, setMessage] = useState<string | undefined>()
  const lastGood = useRef<AircraftState[]>([])

  useEffect(() => {
    if (!observer || !live) {
      setStatus(live ? 'idle' : 'idle')
      return
    }

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let delayMs = POLL_MS

    const schedule = (ms: number) => {
      if (cancelled) return
      timer = window.setTimeout(() => void run(), ms)
    }

    const run = async () => {
      if (document.visibilityState === 'hidden') {
        schedule(delayMs)
        return
      }
      setStatus('loading')
      const pinHexes = pinAircraftIds
        .map((id) => hexFromAircraftId(id))
        .filter((h): h is string => h != null)
      const result = await fetchAircraft(observer, undefined, pinHexes)
      if (cancelled) return
      setMessage(result.message)
      if (result.status === 'ok' && result.aircraft.length >= 0) {
        lastGood.current = result.aircraft
        setAircraft(result.aircraft)
        setStatus('ok')
        delayMs = POLL_MS
      } else if (result.status === 'limited') {
        setAircraft(lastGood.current)
        setStatus('limited')
        delayMs = POLL_BACKOFF_MS
      } else {
        setAircraft(lastGood.current)
        setStatus(result.status)
        delayMs = POLL_MS
      }
      schedule(delayMs)
    }

    void run()
    return () => {
      cancelled = true
      if (timer != null) clearTimeout(timer)
    }
  }, [observer, live, pinAircraftIds.join('\0')])

  return { aircraft, status, message }
}