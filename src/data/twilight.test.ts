import { describe, expect, it } from 'vitest'
import {
  classifySunPhase,
  computeTwilightEvents,
  sunAltitudeDeg,
} from './twilight'

const budapest = { lat: 47.5, lon: 19.04, altM: 0 }

describe('twilight', () => {
  it('classifies sun phase from altitude', () => {
    expect(classifySunPhase(10)).toBe('day')
    expect(classifySunPhase(-3)).toBe('civil')
    expect(classifySunPhase(-9)).toBe('nautical')
    expect(classifySunPhase(-15)).toBe('astronomical')
    expect(classifySunPhase(-25)).toBe('night')
  })

  it('finds sunset before civil dusk on a mid-latitude summer day', () => {
    const day = new Date(2026, 5, 21, 12, 0, 0)
    const start = day.getTime() - 2 * 3_600_000
    const end = day.getTime() + 14 * 3_600_000
    const events = computeTwilightEvents(budapest, start, end)
    const kinds = events.map((e) => e.kind)
    const sunset = events.find((e) => e.kind === 'sunset')
    const civilDusk = events.find((e) => e.kind === 'civilDusk')
    expect(sunset).toBeDefined()
    expect(civilDusk).toBeDefined()
    if (sunset && civilDusk) {
      expect(sunset.ms).toBeLessThan(civilDusk.ms)
    }
    expect(kinds).toContain('sunset')
  })

  it('returns no sunset in polar midsummer', () => {
    const nord = { lat: 78, lon: 16, altM: 0 }
    const mid = new Date(2026, 5, 21, 0, 0, 0).getTime()
    const events = computeTwilightEvents(nord, mid, mid + 24 * 3_600_000)
    expect(events.some((e) => e.kind === 'sunset')).toBe(false)
    expect(sunAltitudeDeg(nord, new Date(mid + 12 * 3_600_000))).toBeGreaterThan(0)
  })
})