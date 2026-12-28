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

  it('adds catalog and altitude rows for minor Starlink objects', () => {
    const meta = parseNoradMeta({
      NORAD_CAT_ID: 61234,
      OBJECT_ID: '2020-001A',
      INCLINATION: 53.1,
      ECCENTRICITY: 0.0001,
      MEAN_MOTION: 15.2,
      CATALOG_GROUP: 'starlink',
    })!
    const t = enrichSatelliteTarget(
      {
        id: 'sat-61234',
        kind: 'satellite',
        label: 'STARLINK-1234',
        azimuthDeg: 90,
        elevationDeg: 30,
        satelliteLabeled: false,
        norad: 61234,
        rangeKm: 1200,
        speedKmh: 27000,
      },
      meta,
      () => '—',
    )
    expect(t.description).toContain('Starlink')
    expect(t.details?.some((d) => d.label === 'Catalog')).toBe(true)
    expect(t.details?.some((d) => d.label === 'Approx. altitude')).toBe(true)
  })
})