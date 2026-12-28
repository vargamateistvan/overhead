import { describe, expect, it } from 'vitest'
import { enrichSatelliteTarget, parseNoradMeta } from './satelliteFacts'

describe('satelliteFacts', () => {
  it('parses OMM inclination and period', () => {
    const meta = parseNoradMeta({
      NORAD_CAT_ID: 25544,
      OBJECT_ID: '1998-067A',
      INCLINATION: 51.63,
      ECCENTRICITY: 0.0007,
      MEAN_MOTION: 15.5,
    })
    expect(meta?.periodMin).toBeCloseTo((24 * 60) / 15.5, 1)
    expect(meta?.inclinationDeg).toBeCloseTo(51.63)
  })

  it('labels ISS with station copy', () => {
    const t = enrichSatelliteTarget(
      {
        id: 'sat-25544',
        kind: 'satellite',
        label: 'ISS (ZARYA)',
        azimuthDeg: 180,
        elevationDeg: 45,
        satelliteLabeled: true,
        norad: 25544,
        rangeKm: 420,
        speedKmh: 27600,
      },
      parseNoradMeta({
        NORAD_CAT_ID: 25544,
        OBJECT_ID: '1998-067A',
        INCLINATION: 51.6,
        ECCENTRICITY: 0,
        MEAN_MOTION: 15.5,
      })!,
      (az, el) => `${az}-${el}`,
    )
    expect(t.subtitle).toContain('station')
    expect(t.description).toContain('International Space Station')
    expect(t.details?.some((d) => d.label === 'NORAD ID')).toBe(true)
  })
})