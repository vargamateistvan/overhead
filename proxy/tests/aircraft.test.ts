import { describe, expect, it } from 'vitest'
import {
  aircraftCacheKey,
  clampNum,
  capsuleRelayUrl,
  fiAircraftUrl,
  isAdsbAircraftJson,
  lolAircraftUrl,
  valTownRelayUrl,
} from '../src/aircraft'

describe('clampNum', () => {
  it('clamps latitude', () => {
    expect(clampNum('45', -90, 90)).toBe(45)
    expect(clampNum('100', -90, 90)).toBeNull()
  })
})

describe('aircraftCacheKey', () => {
  it('rounds lat/lon to two decimals', () => {
    expect(aircraftCacheKey(37.7749, -122.4194, 150)).toContain('lat=37.77')
    expect(aircraftCacheKey(37.7749, -122.4194, 150)).toContain('lon=-122.42')
  })
})

describe('isAdsbAircraftJson', () => {
  it('accepts adsb-style payload', () => {
    expect(isAdsbAircraftJson('{"ac":[],"msg":"ok"}')).toBe(true)
  })

  it('rejects HTML challenge pages', () => {
    expect(isAdsbAircraftJson('<!DOCTYPE html><title>Attention Required')).toBe(false)
  })
})

describe('upstream URLs', () => {
  it('builds fixed provider paths only', () => {
    expect(lolAircraftUrl(37.77, -122.42, 25)).toBe(
      'https://api.adsb.lol/v2/lat/37.77/lon/-122.42/dist/25',
    )
    expect(fiAircraftUrl(37.77, -122.42, 25)).toBe(
      'https://opendata.adsb.fi/api/v3/lat/37.77/lon/-122.42/dist/25',
    )
    expect(valTownRelayUrl(37.77, -122.42, 25)).toBe(
      'https://adsb-relay.val.run/?lat=37.77&lon=-122.42&radius=25',
    )
    expect(capsuleRelayUrl(37.77, -122.42, 25)).toBe(
      'https://hello-http.val.run/v2/point/37.77/-122.42/25',
    )
  })
})