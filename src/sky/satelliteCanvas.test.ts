import { describe, expect, it } from 'vitest'
import type { SkyTarget } from '../types'
import {
  clientToDomeViewBox,
  minorSatelliteLabelFontSize,
  pickNearestSatellite,
  satelliteShortLabel,
  shouldDrawMinorSatelliteLabels,
} from './satelliteCanvas'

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

describe('clientToDomeViewBox', () => {
  it('maps the surface center to the dome origin', () => {
    const rect = new DOMRect(100, 50, 400, 400)
    const vb = clientToDomeViewBox(300, 250, rect, { x: 0, y: 0 }, 1)
    expect(vb.x).toBeCloseTo(0, 4)
    expect(vb.y).toBeCloseTo(0, 4)
  })
})

describe('minor satellite labels when zoomed', () => {
  it('enables labels from 150% zoom', () => {
    expect(shouldDrawMinorSatelliteLabels(1.4)).toBe(false)
    expect(shouldDrawMinorSatelliteLabels(1.5)).toBe(true)
    expect(minorSatelliteLabelFontSize(1.2)).toBe(0)
    expect(minorSatelliteLabelFontSize(2)).toBeGreaterThan(6)
  })

  it('shortens Starlink names', () => {
    expect(satelliteShortLabel('STARLINK-1234')).toBe('SL 1234')
  })
})