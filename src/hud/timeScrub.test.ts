import { describe, expect, it } from 'vitest'
import {
  clampTimeMs,
  defaultScrubWindow,
  fromDatetimeLocalValue,
  formatOffsetFromNow,
  toDatetimeLocalValue,
  MS_PER_HOUR,
} from './timeScrub'

describe('timeScrub', () => {
  it('defaultScrubWindow spans 12h back and 48h forward', () => {
    const now = Date.UTC(2026, 5, 1, 12, 0, 0)
    const { startMs, endMs } = defaultScrubWindow(now)
    expect(endMs - startMs).toBe(60 * MS_PER_HOUR)
    expect(startMs).toBe(now - 12 * MS_PER_HOUR)
    expect(endMs).toBe(now + 48 * MS_PER_HOUR)
  })

  it('round-trips datetime-local', () => {
    const d = new Date(2026, 0, 15, 20, 30, 45)
    const raw = toDatetimeLocalValue(d)
    expect(raw).toBe('2026-01-15T20:30')
    const parsed = fromDatetimeLocalValue(raw)
    expect(parsed?.getTime()).toBe(new Date(2026, 0, 15, 20, 30, 0).getTime())
  })

  it('clamps time into window', () => {
    expect(clampTimeMs(50, 0, 100)).toBe(50)
    expect(clampTimeMs(-5, 0, 100)).toBe(0)
    expect(clampTimeMs(200, 0, 100)).toBe(100)
  })

  it('formats offset from now', () => {
    const now = 1_000_000
    expect(formatOffsetFromNow(now, now)).toBe('now')
    expect(formatOffsetFromNow(now + 15 * 60_000, now)).toBe('+15m')
    expect(formatOffsetFromNow(now - 90 * 60_000, now)).toBe('−1h 30m')
  })
})