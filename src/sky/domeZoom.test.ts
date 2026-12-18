import { describe, expect, it } from 'vitest'
import {
  clampDomePan,
  clampDomeZoom,
  domeSvgViewBox,
  panForZoomAtFocal,
  scaleDomeZoom,
  stepDomeZoom,
} from './domeZoom'

describe('domeZoom', () => {
  it('clamps to min and max', () => {
    expect(clampDomeZoom(0.5)).toBe(0.85)
    expect(clampDomeZoom(5)).toBe(2.75)
    expect(clampDomeZoom(1.2)).toBe(1.2)
  })

  it('steps zoom', () => {
    expect(stepDomeZoom(1, 0.25)).toBe(1.25)
    expect(stepDomeZoom(2.7, 0.25)).toBe(2.75)
  })

  it('scales zoom', () => {
    expect(scaleDomeZoom(1, 1.1)).toBe(1.1)
    expect(scaleDomeZoom(1, 0.9)).toBe(0.9)
  })

  it('zooms toward a focal point', () => {
    const next = panForZoomAtFocal({ x: 0, y: 0 }, 1, 2, 100, 0)
    expect(next.x).toBeCloseTo(-100)
    expect(next.y).toBeCloseTo(0)
  })

  it('clears pan at 1x zoom', () => {
    expect(clampDomePan({ x: 80, y: -40 }, 1, 400)).toEqual({ x: 0, y: 0 })
  })

  it('narrows svg viewBox when zoomed in', () => {
    const full = domeSvgViewBox(1, { x: 0, y: 0 }, 400)
    const zoomed = domeSvgViewBox(2, { x: 0, y: 0 }, 400)
    expect(full).toBe('-470 -470 940 940')
    expect(zoomed).toBe('-235 -235 470 470')
  })
})