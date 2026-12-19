import { describe, expect, it } from 'vitest'
import { AIRCRAFT_TRAIL_MAX, appendAircraftSamples, trailForHex } from './aircraftTrails'
import type { AircraftState } from '../types'

function ac(hex: string, az: number, el: number): AircraftState {
  return {
    hex,
    callsign: '',
    lat: 0,
    lon: 0,
    altFt: 30000,
    azimuthDeg: az,
    elevationDeg: el,
  }
}

describe('aircraftTrails', () => {
  it('keeps a bounded history per hex', () => {
    let store = new Map()
    for (let i = 0; i < AIRCRAFT_TRAIL_MAX + 3; i++) {
      store = appendAircraftSamples(store, [ac('abc', 10 + i, 20)], i * 1000)
    }
    const trail = trailForHex(store, 'abc')
    expect(trail.length).toBe(AIRCRAFT_TRAIL_MAX)
    expect(trail[0].azimuthDeg).toBe(13)
  })

  it('tracks separate aircraft', () => {
    const store = appendAircraftSamples(
      new Map(),
      [ac('aaa', 1, 2), ac('bbb', 3, 4)],
      100,
    )
    expect(trailForHex(store, 'aaa').length).toBe(1)
    expect(trailForHex(store, 'bbb')[0].elevationDeg).toBe(4)
  })
})