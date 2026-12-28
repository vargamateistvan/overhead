import { describe, expect, it } from 'vitest'
import {
  fusedHeadingTargetDeg,
  iosCompassHeading,
  lookDirectionFromOrientation,
  overheadHeadingDeg,
  screenRollDeg,
  shortestHeadingDeltaDeg,
  smoothHeadingDeg,
  tiltCompensatedHeadingDeg,
} from './orientationMath'

describe('orientationMath', () => {
  it('smooths heading across the 0/360 wrap', () => {
    expect(shortestHeadingDeltaDeg(350, 10)).toBe(20)
    expect(shortestHeadingDeltaDeg(10, 350)).toBe(-20)
    expect(smoothHeadingDeg(350, 10, 1)).toBe(10)
  })

  it('reads a flat phone pointing north, east, and west', () => {
    expect(tiltCompensatedHeadingDeg(0, 0, 0)).toBeCloseTo(0, 5)
    expect(tiltCompensatedHeadingDeg(270, 0, 0)).toBeCloseTo(90, 5)
    expect(tiltCompensatedHeadingDeg(90, 0, 0)).toBeCloseTo(270, 5)
  })

  it('keeps heading stable when the phone is tilted in portrait', () => {
    expect(tiltCompensatedHeadingDeg(0, 70, 0)).toBeCloseTo(0, 5)
    expect(tiltCompensatedHeadingDeg(270, 70, 8)).toBeCloseTo(90, 0)
  })

  it('uses the screen-up edge in landscape', () => {
    expect(tiltCompensatedHeadingDeg(0, 0, 0, 90)).toBeCloseTo(90, 5)
  })

  it('points the back of an upright phone at the horizon', () => {
    const look = lookDirectionFromOrientation(0, 90, 0)
    expect(look?.azimuthDeg).toBeCloseTo(0, 5)
    expect(look?.elevationDeg).toBeCloseTo(0, 5)
  })

  it('raises look elevation when the phone tilts toward the sky', () => {
    const look = lookDirectionFromOrientation(0, 135, 0)
    expect(look?.azimuthDeg).toBeCloseTo(0, 5)
    expect(look?.elevationDeg).toBeCloseTo(45, 5)
  })

  it('falls back to facing direction when the phone is upright', () => {
    expect(tiltCompensatedHeadingDeg(0, 90, 0)).toBeNull()
    expect(overheadHeadingDeg(0, 90, 0)).toBeCloseTo(0, 5)
  })

  it('reports near-zero roll when the phone is held upright', () => {
    expect(screenRollDeg(0, 90, 0)).toBeCloseTo(0, 4)
  })

  it('prefers iOS compass over gyro fusion', () => {
    expect(fusedHeadingTargetDeg(120, 45, 200, 80)).toBe(45)
  })

  it('fuses relative gyro with a learned compass offset on Android', () => {
    expect(fusedHeadingTargetDeg(100, null, null, -20)).toBe(80)
    expect(fusedHeadingTargetDeg(100, null, 80, null)).toBe(80)
  })

  it('adjusts iOS compass heading for screen rotation and rejects bad accuracy', () => {
    const north = {
      webkitCompassHeading: 0,
      webkitCompassAccuracy: 12,
    } as DeviceOrientationEvent & { webkitCompassHeading: number; webkitCompassAccuracy: number }
    expect(iosCompassHeading(north)).toBe(0)

    const bad = {
      webkitCompassHeading: 40,
      webkitCompassAccuracy: -1,
    } as DeviceOrientationEvent & { webkitCompassHeading: number; webkitCompassAccuracy: number }
    expect(iosCompassHeading(bad)).toBeNull()
  })
})