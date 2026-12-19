import { describe, expect, it } from 'vitest'
import {
  buildMilkyWayQuads,
  milkyWayIntensity,
  projectSkyPolylineToSegments,
  type MilkyWaySample,
} from './milkyWay'

describe('milkyWayIntensity', () => {
  it('is brighter toward the galactic center than the anticenter', () => {
    expect(milkyWayIntensity(0, 2)).toBeGreaterThan(milkyWayIntensity(180, 2))
  })

  it('falls off away from the galactic plane', () => {
    expect(milkyWayIntensity(180, 4)).toBeGreaterThan(milkyWayIntensity(180, 16))
  })

  it('brightens along major star clouds', () => {
    expect(milkyWayIntensity(66, 1)).toBeGreaterThan(milkyWayIntensity(100, 1))
  })
})

describe('buildMilkyWayQuads', () => {
  const project = (az: number, el: number) => ({
    x: az,
    y: el,
    visible: el > 0,
  })

  it('skips tiles that cross the horizon', () => {
    const row = (b: number, els: number[]): MilkyWaySample[] =>
      els.map((el, i) => ({ l: i * 10, b, az: i * 10, el }))
    const mesh = [row(-4, [20, 18, -2, 16]), row(4, [22, 19, -1, 17])]
    expect(buildMilkyWayQuads(mesh, project)).toHaveLength(1)
  })
})

describe('projectSkyPolylineToSegments', () => {
  const project = (az: number, el: number) => ({
    x: az,
    y: el,
    visible: el > 0,
  })

  it('breaks across below-horizon gaps', () => {
    const line = [
      { az: 10, el: 30 },
      { az: 15, el: 35 },
      { az: 20, el: 0 },
      { az: 30, el: 25 },
      { az: 40, el: 35 },
    ]
    const segments = projectSkyPolylineToSegments(line, project)
    expect(segments).toHaveLength(2)
  })

  it('keeps a near-zenith run connected across a large azimuth change', () => {
    const line = [
      { az: 10, el: 80 },
      { az: 200, el: 82 },
      { az: 205, el: 78 },
    ]
    const segments = projectSkyPolylineToSegments(line, project)
    expect(segments).toHaveLength(1)
  })
})