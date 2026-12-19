import { describe, expect, it } from 'vitest'
import { upcomingAstronomyEvents } from './astronomyEvents'

describe('astronomyEvents', () => {
  it('returns events sorted by time', () => {
    const now = Date.parse('2026-06-01T12:00:00.000Z')
    const events = upcomingAstronomyEvents(now, 20)
    expect(events.length).toBeGreaterThan(0)
    for (let i = 1; i < events.length; i++) {
      expect(Date.parse(events[i].at)).toBeGreaterThanOrEqual(Date.parse(events[i - 1].at))
    }
  })
})