import type { AircraftState } from '../types'

export const AIRCRAFT_TRAIL_MAX = 8

export type AircraftSample = {
  t: number
  azimuthDeg: number
  elevationDeg: number
}

export type AircraftTrailStore = Map<string, AircraftSample[]>

export function appendAircraftSamples(
  store: AircraftTrailStore,
  aircraft: AircraftState[],
  nowMs: number,
): AircraftTrailStore {
  const next = new Map(store)
  const seen = new Set<string>()
  for (const ac of aircraft) {
    const hex = ac.hex.toLowerCase()
    seen.add(hex)
    const prev = next.get(hex) ?? []
    const sample: AircraftSample = {
      t: nowMs,
      azimuthDeg: ac.azimuthDeg,
      elevationDeg: ac.elevationDeg,
    }
    const last = prev[prev.length - 1]
    if (
      last &&
      last.azimuthDeg === sample.azimuthDeg &&
      last.elevationDeg === sample.elevationDeg
    ) {
      continue
    }
    const updated = [...prev, sample].slice(-AIRCRAFT_TRAIL_MAX)
    next.set(hex, updated)
  }
  for (const hex of next.keys()) {
    if (!seen.has(hex)) {
      const trail = next.get(hex)!
      if (trail.length <= 1) next.delete(hex)
    }
  }
  return next
}

export function dropStaleTrails(
  store: AircraftTrailStore,
  seenHexes: Set<string>,
  missingGracePolls: Map<string, number>,
): AircraftTrailStore {
  const next = new Map(store)
  for (const hex of next.keys()) {
    if (seenHexes.has(hex)) {
      missingGracePolls.delete(hex)
      continue
    }
    const misses = (missingGracePolls.get(hex) ?? 0) + 1
    missingGracePolls.set(hex, misses)
    if (misses > 2) {
      next.delete(hex)
      missingGracePolls.delete(hex)
    }
  }
  return next
}

export function trailForHex(store: AircraftTrailStore, hex: string): AircraftSample[] {
  return store.get(hex.toLowerCase()) ?? []
}