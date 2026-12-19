import { useEffect, useRef, useState } from 'react'
import type { AircraftState } from '../types'
import {
  appendAircraftSamples,
  dropStaleTrails,
  type AircraftTrailStore,
  trailForHex,
} from './aircraftTrails'

export function useAircraftTrails(
  aircraft: AircraftState[],
  live: boolean,
  focusHex: string | null,
  observerKey: string | null,
) {
  const [store, setStore] = useState<AircraftTrailStore>(() => new Map())
  const missRef = useRef<Map<string, number>>(new Map())
  const prevLive = useRef(live)

  useEffect(() => {
    setStore(new Map())
    missRef.current = new Map()
  }, [observerKey])

  useEffect(() => {
    if (!live) {
      if (prevLive.current) setStore(new Map())
      prevLive.current = live
      return
    }
    prevLive.current = live
    const nowMs = Date.now()
    setStore((s) => {
      const withSamples = appendAircraftSamples(s, aircraft, nowMs)
      const seen = new Set(aircraft.map((a) => a.hex.toLowerCase()))
      return dropStaleTrails(withSamples, seen, missRef.current)
    })
  }, [aircraft, live])

  const hex = focusHex?.replace(/^ac-/i, '').toLowerCase() ?? null
  return hex && live ? trailForHex(store, hex) : []
}