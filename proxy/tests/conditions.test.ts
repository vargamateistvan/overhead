import { describe, expect, it } from 'vitest'
import { openMeteoUrl, parseOpenMeteoConditions } from '../src/routes/conditions'

describe('parseOpenMeteoConditions', () => {
  it('maps current fields', () => {
    const parsed = parseOpenMeteoConditions(
      { current: { cloud_cover: 42, visibility: 12000, is_day: 0 } },
      '2026-01-01T00:00:00.000Z',
    )
    expect(parsed).toEqual({
      cloudCoverPct: 42,
      visibilityM: 12000,
      isDay: false,
      fetchedAt: '2026-01-01T00:00:00.000Z',
      relativeHumidityPct: null,
      dewpointC: null,
      windSpeedMs: null,
      cloudLowPct: null,
      cloudMidPct: null,
      cloudHighPct: null,
    })
  })
})

describe('openMeteoUrl', () => {
  it('requests cloud cover and visibility', () => {
    const url = openMeteoUrl(47.5, 19.0)
    expect(url).toContain('api.open-meteo.com')
    expect(url).toContain('cloud_cover')
  })
})