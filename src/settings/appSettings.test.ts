import { describe, expect, it } from 'vitest'
import { defaultAppSettings, parseAppSettings } from './appSettings'

describe('appSettings', () => {
  it('parses valid settings', () => {
    const base = defaultAppSettings()
    const parsed = parseAppSettings(
      JSON.stringify({ ...base, live: false, pausedAt: '2026-01-01T12:00:00.000Z' }),
    )
    expect(parsed?.live).toBe(false)
    expect(parsed?.pausedAt).toBe('2026-01-01T12:00:00.000Z')
    expect(parsed?.satelliteFilter).toBe('primary')
  })

  it('rejects invalid payloads', () => {
    expect(parseAppSettings('not json')).toBeNull()
    expect(parseAppSettings(JSON.stringify({ v: 2 }))).toBeNull()
    expect(parseAppSettings(JSON.stringify({ v: 1, live: 'yes' }))).toBeNull()
  })
})