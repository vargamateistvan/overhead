import { describe, expect, it } from 'vitest'
import {
  aimProject,
  aircraftDomeLabelPos,
  altAzToSvg,
  aircraftElevationDeg,
  haversineDistanceM,
  isAboveHorizon,
} from './project'
import { HORIZON_R, elevationDegForRingRadius } from './constants'

describe('altAzToSvg', () => {
  it('places zenith at origin', () => {
    const { x, y } = altAzToSvg(0, 90)
    expect(x).toBeCloseTo(0, 5)
    expect(y).toBeCloseTo(0, 5)
  })

  it('places horizon at HORIZON_R', () => {
    const north = altAzToSvg(0, 0)
    expect(north.y).toBeCloseTo(-HORIZON_R, 1)
  })
})

describe('isAboveHorizon', () => {
  it('culls below horizon', () => {
    expect(isAboveHorizon(0)).toBe(false)
    expect(isAboveHorizon(0.1)).toBe(true)
  })
})

describe('aircraftElevationDeg', () => {
  it('increases with aircraft altitude', () => {
    const low = aircraftElevationDeg(0, 5000, 20_000)
    const high = aircraftElevationDeg(0, 35_000, 20_000)
    expect(high).toBeGreaterThan(low)
  })
})

describe('haversineDistanceM', () => {
  it('is zero for same point', () => {
    expect(haversineDistanceM(37.77, -122.42, 37.77, -122.42)).toBeCloseTo(0, 0)
  })
})

describe('elevationDegForRingRadius', () => {
  it('maps horizon radius to 0° and zenith to 90°', () => {
    expect(elevationDegForRingRadius(HORIZON_R)).toBe(0)
    expect(elevationDegForRingRadius(0)).toBe(90)
    expect(elevationDegForRingRadius(205)).toBe(45)
  })
})

describe('aimProject', () => {
  it('keeps a higher target above the boresight when roll is zero', () => {
    const pos = aimProject(0, 50, 0, 40)
    expect(pos.visible).toBe(true)
    expect(pos.y).toBeLessThan(0)
    expect(pos.x).toBeCloseTo(0, 4)
  })

  it('rotates the view when the phone rolls', () => {
    const flat = aimProject(0, 50, 0, 40, 0)
    const rolled = aimProject(0, 50, 0, 40, 90)
    expect(rolled.x).toBeCloseTo(-flat.y, 4)
    expect(rolled.y).toBeCloseTo(flat.x, 4)
  })
})

describe('aircraftDomeLabelPos', () => {
  it('pulls labels inward near the horizon ring', () => {
    const x = 0
    const y = -HORIZON_R + 20
    const labels = aircraftDomeLabelPos(x, y)
    expect(labels.line1.y).toBeGreaterThan(y)
  })
})