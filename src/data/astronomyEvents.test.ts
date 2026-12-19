import { describe, expect, it } from 'vitest'
import {
  ISS_PASS_EVENT_ID,
  upcomingAstronomyEvents,
} from './astronomyEvents'

describe('astronomyEvents', () => {
  it('returns events sorted by time', () => {
    const now = Date.parse('2026-06-01T12:00:00.000Z')
    const events = upcomingAstronomyEvents(now, 20)
    expect(events.length).toBeGreaterThan(0)
    for (let i = 1; i < events.length; i++) {
      expect(Date.parse(events[i].at)).toBeGreaterThanOrEqual(Date.parse(events[i - 1].at))
    }
  })

  it('merges a live ISS pass into upcoming events by time', () => {
    const now = Date.parse('2026-06-01T12:00:00.000Z')
    const without = upcomingAstronomyEvents(now, 20)
    const peakTimeMs = now + 6 * 3_600_000
    const withIss = upcomingAstronomyEvents(now, 20, { peakTimeMs, peakElDeg: 62 })
    const added = withIss.find((e) => e.id === ISS_PASS_EVENT_ID)
    expect(added).toMatchObject({ kind: 'issPass', title: 'ISS pass', detail: 'Max 62°' })
    expect(withIss.length).toBe(without.length + 1)
    for (let i = 1; i < withIss.length; i++) {
      expect(Date.parse(withIss[i].at)).toBeGreaterThanOrEqual(Date.parse(withIss[i - 1].at))
    }
  })
})