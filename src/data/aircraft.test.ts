import { describe, expect, it } from 'vitest'
import {
  AIRCRAFT_MAX_DISPLAY,
  AIRCRAFT_MIN_ELEVATION_DEG,
  aircraftDisplayScale,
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
    trackDeg: 90,
    azimuthDeg: 0,
    elevationDeg: el,
  }
}

describe('aircraftDisplayScale', () => {
  it('scales heavy and light types', () => {
    expect(aircraftDisplayScale('A388')).toBe(1.4)
    expect(aircraftDisplayScale('C172')).toBe(0.72)
    expect(aircraftDisplayScale('B738')).toBe(1.05)
  })

  it('uses altitude when type is unknown', () => {
    expect(aircraftDisplayScale(undefined, 3000)).toBe(0.78)
    expect(aircraftDisplayScale(undefined, 35_000)).toBe(1.12)
  })
})

describe('prioritizeAircraftForDome', () => {
  it('drops low elevation traffic', () => {
    const out = prioritizeAircraftForDome([ac(3), ac(15)])
    expect(out).toHaveLength(1)
    expect(out[0]?.elevationDeg).toBe(15)
  })

  it('keeps pinned aircraft when over the display cap', () => {
    const many = Array.from({ length: AIRCRAFT_MAX_DISPLAY + 5 }, (_, i) =>
      ac(30 + i * 0.1, 10000, `h${i}`),
    )
    const pinned = ac(12, 5000, 'pinned')
    const out = prioritizeAircraftForDome([...many, pinned], ['pinned'])
    expect(out.some((a) => a.hex === 'pinned')).toBe(true)
  })

  it('caps count and prefers higher elevation', () => {
    const many = Array.from({ length: 50 }, (_, i) => ac(i % 90, 10000, `h${i}`))
    const out = prioritizeAircraftForDome(many)
    expect(out.length).toBe(AIRCRAFT_MAX_DISPLAY)
    expect(out[0]!.elevationDeg).toBeGreaterThanOrEqual(out.at(-1)!.elevationDeg)
    expect(out.every((a) => a.elevationDeg >= AIRCRAFT_MIN_ELEVATION_DEG)).toBe(true)
  })
})