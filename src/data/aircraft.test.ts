import { describe, expect, it } from 'vitest'
import {
  AIRCRAFT_MAX_DISPLAY,
  AIRCRAFT_MIN_ELEVATION_DEG,
  prioritizeAircraftForDome,
} from './aircraft'
import type { AircraftState } from '../types'

function ac(el: number, alt = 10000, hex = 'abc'): AircraftState {
  return {
    hex,
    callsign: hex,
    lat: 0,
    lon: 0,
    altFt: alt,
    speedKt: 200,
    trackDeg: 0,
    azimuthDeg: 0,
    elevationDeg: el,
  }
}

describe('prioritizeAircraftForDome', () => {
  it('drops low elevation traffic', () => {
    const out = prioritizeAircraftForDome([ac(3), ac(15)])
    expect(out).toHaveLength(1)
    expect(out[0]?.elevationDeg).toBe(15)
  })

  it('caps count and prefers higher elevation', () => {
    const many = Array.from({ length: 50 }, (_, i) => ac(i % 90, 10000, `h${i}`))
    const out = prioritizeAircraftForDome(many)
    expect(out.length).toBe(AIRCRAFT_MAX_DISPLAY)
    expect(out[0]!.elevationDeg).toBeGreaterThanOrEqual(out.at(-1)!.elevationDeg)
    expect(out.every((a) => a.elevationDeg >= AIRCRAFT_MIN_ELEVATION_DEG)).toBe(true)
  })
})