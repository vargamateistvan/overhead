import { describe, expect, it } from 'vitest'
import { ISS_SAT_ID } from '../data/satellites'
import type { SkyTarget } from '../types'
import { prepareSatellitesForDomeDraw, splitSatellitesForRender } from './satelliteDome'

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

  it('splits minors to canvas and primaries to svg', () => {
    const iss = sat(ISS_SAT_ID, true, 0, 60)
    const minor = sat('sat-minor', false, 120, 40)
    const primary = sat('sat-54149', true, 200, 55)
    const prepared = prepareSatellitesForDomeDraw([minor, primary, iss], (az, el) => ({
      x: az * 10,
      y: el * 10,
      visible: true,
    }))
    const { svgSatellites, canvasSatellites } = splitSatellitesForRender(prepared, null)
    expect(svgSatellites.map((t) => t.id).sort()).toEqual([ISS_SAT_ID, 'sat-54149'].sort())
    expect(canvasSatellites.map((t) => t.id)).toEqual(['sat-minor'])
  })
})