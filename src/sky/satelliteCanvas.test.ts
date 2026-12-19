import { describe, expect, it } from 'vitest'
import type { SkyTarget } from '../types'
import { pickNearestSatellite } from './satelliteCanvas'

function sat(id: string, az: number, el: number): SkyTarget {
  return {
    id,
    kind: 'satellite',
    label: id,
    azimuthDeg: az,
    elevationDeg: el,
  }
}

describe('pickNearestSatellite', () => {
  const project = (az: number, el: number) => ({
    x: az,
    y: el,
    visible: el > 0,
  })

  it('picks the nearest visible satellite within radius', () => {
    const targets = [sat('a', 10, 40), sat('b', 12, 41), sat('c', 80, 80)]
    expect(pickNearestSatellite(targets, project, 11, 40.5, 5)).toBe('a')
    expect(pickNearestSatellite(targets, project, 11.8, 40.8, 3)).toBe('b')
  })

  it('returns null when nothing is close enough', () => {
    expect(pickNearestSatellite([sat('a', 0, 30)], project, 50, 50, 5)).toBeNull()
  })
})