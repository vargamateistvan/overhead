import { useEffect, useRef, useState } from 'react'
import type { AircraftState, Observer } from '../types'
import { fetchAircraft, type AircraftFeedStatus } from './aircraft'

const POLL_MS = 12_000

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

    const run = async () => {
      if (document.visibilityState === 'hidden') return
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
      } else if (result.status === 'limited') {
        setAircraft(lastGood.current)
        setStatus('limited')
      } else {
        setAircraft(lastGood.current)
        setStatus(result.status)
      }
    }

    void run()
    const id = window.setInterval(run, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [observer, live, pinAircraftIds.join('\0')])

  return { aircraft, status, message }
}