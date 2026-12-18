import { describe, expect, it } from 'vitest'
import { ISS_SAT_ID } from '../data/satellites'
import type { SkyTarget } from '../types'
import { prepareSatellitesForDomeDraw } from './satelliteDome'

function sat(id: string, labeled?: boolean, az = 0, el = 45): SkyTarget {
  return {
    id,
    kind: 'satellite',
    label: id,
    azimuthDeg: az,
    elevationDeg: el,
    satelliteLabeled: labeled,
  }
}

describe('prepareSatellitesForDomeDraw', () => {
  it('drops minor satellites stacked on ISS', () => {
    const iss = sat(ISS_SAT_ID)
    const minor = sat('sat-99', false, 10, 50)
    const out = prepareSatellitesForDomeDraw([minor, iss], () => ({
      x: 20,
      y: 30,
      visible: true,
    }))
    expect(out.map((t) => t.id)).toEqual([ISS_SAT_ID])
  })

  it('keeps labeled primaries near ISS', () => {
    const iss = sat(ISS_SAT_ID)
    const hubble = sat('sat-20580', true)
    const out = prepareSatellitesForDomeDraw([iss, hubble], () => ({
      x: 5,
      y: 5,
      visible: true,
    }))
    expect(out).toHaveLength(2)
  })
})