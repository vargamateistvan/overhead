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

  it('hides labeled primaries stacked on ISS', () => {
    const iss = sat(ISS_SAT_ID)
    const progress = sat('sat-54149', true)
    const out = prepareSatellitesForDomeDraw([iss, progress], () => ({
      x: 12,
      y: 12,
      visible: true,
    }))
    expect(out.map((t) => t.id)).toEqual([ISS_SAT_ID])
  })

  it('keeps selection visible on ISS stack', () => {
    const iss = sat(ISS_SAT_ID)
    const progress = sat('sat-54149', true)
    const out = prepareSatellitesForDomeDraw(
      [iss, progress],
      () => ({ x: 20, y: 20, visible: true }),
      'sat-54149',
    )
    expect(out).toHaveLength(2)
  })
})