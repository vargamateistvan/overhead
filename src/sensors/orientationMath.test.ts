import { describe, expect, it } from 'vitest'
import {
  boresightFromDeviceTilt,
  compassHeadingFromEvent,
  shortestHeadingDeltaDeg,
  smoothHeadingDeg,
} from './orientationMath'

describe('orientationMath', () => {
  it('smooths heading across the 0/360 wrap', () => {
    expect(shortestHeadingDeltaDeg(350, 10)).toBe(20)
    expect(shortestHeadingDeltaDeg(10, 350)).toBe(-20)
    expect(smoothHeadingDeg(350, 10, 1)).toBe(10)
  })

  it('reads webkit compass heading', () => {
    const e = { webkitCompassHeading: 123, alpha: 40 } as DeviceOrientationEvent & {
      webkitCompassHeading: number
    }
    expect(compassHeadingFromEvent(e)).toBe(123)
  })

  it('reads absolute alpha with screen rotation', () => {
    const e = { alpha: 90, absolute: true } as DeviceOrientationEvent & { absolute: boolean }
    expect(compassHeadingFromEvent(e, { trustRelativeAlpha: false })).toBe(270)
  })

  it('maps device tilt to sky elevation', () => {
    expect(boresightFromDeviceTilt(0, 0, 0)?.elevationDeg).toBeCloseTo(90, 5)
    expect(boresightFromDeviceTilt(45, 90, 0)?.elevationDeg).toBeCloseTo(0, 5)
  })
})