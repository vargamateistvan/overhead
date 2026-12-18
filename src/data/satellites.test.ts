import { describe, expect, it } from 'vitest'
import { filterSatellitesByTier, isPrimarySatellite } from './satellites'
import type { SkyTarget } from '../types'

function sat(id: string, labeled?: boolean): SkyTarget {
  return {
    id,
    kind: 'satellite',
    label: id,
    azimuthDeg: 0,
    elevationDeg: 45,
    satelliteLabeled: labeled,
  }
}

describe('satellites', () => {
  it('treats ISS and labeled catalog sats as primary', () => {
    expect(isPrimarySatellite(sat('sat-25544'))).toBe(true)
    expect(isPrimarySatellite(sat('sat-1', true))).toBe(true)
    expect(isPrimarySatellite(sat('sat-2', false))).toBe(false)
  })

  it('filters by tier', () => {
    const targets = [sat('sat-25544'), sat('sat-1', true), sat('sat-2', false)]
    expect(filterSatellitesByTier(targets, 'all')).toHaveLength(3)
    expect(filterSatellitesByTier(targets, 'primary').map((t) => t.id)).toEqual([
      'sat-25544',
      'sat-1',
    ])
    expect(filterSatellitesByTier(targets, 'minor').map((t) => t.id)).toEqual(['sat-2'])
  })
})