import { describe, expect, it } from 'vitest'
import { formatAuroraLine } from './spaceWeather'

describe('formatAuroraLine', () => {
  it('shows hint for high latitude, night, and elevated Kp', () => {
    expect(formatAuroraLine({ kp: 5, observedAt: '' }, 64, -10)).toBe(
      'Kp 5 — aurora possible tonight',
    )
    expect(formatAuroraLine({ kp: 5, observedAt: '' }, 40, -10)).toBeNull()
    expect(formatAuroraLine({ kp: 2, observedAt: '' }, 64, -10)).toBeNull()
  })
})