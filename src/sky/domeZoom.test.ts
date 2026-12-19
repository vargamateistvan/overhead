import { describe, expect, it } from 'vitest'
import {
  clampDomePan,
  clampDomeZoom,
  domeSvgOversampleScale,
  domeZoomFromPercent,
  domeZoomToPercent,
  isDefaultDomeZoom,
  panForZoomAtFocal,
  scaleDomeZoom,
  shouldShowCelestialNames,
  shouldShowStarName,
  starMagnitudeLabelCutoff,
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

  it('keeps a limited pan at 1x when rest pan is enabled', () => {
    expect(clampDomePan({ x: 80, y: -400 }, 1, 400, true)).toEqual({ x: 80, y: -168 })
  })

  it('oversamples svg raster when zoomed', () => {
    expect(domeSvgOversampleScale(1, 1)).toBe(1)
    expect(domeSvgOversampleScale(2, 1)).toBe(2)
    expect(domeSvgOversampleScale(2.75, 2)).toBe(4)
  })

  it('round-trips zoom percent for the slider', () => {
    expect(domeZoomToPercent(1.24)).toBe(124)
    expect(domeZoomFromPercent(150)).toBe(1.5)
    expect(isDefaultDomeZoom(1)).toBe(true)
    expect(isDefaultDomeZoom(1.02)).toBe(false)
  })

  it('ramps star label cutoff when zoomed in', () => {
    expect(shouldShowCelestialNames(1)).toBe(false)
    expect(shouldShowCelestialNames(1.5)).toBe(true)
    expect(starMagnitudeLabelCutoff(1)).toBe(1.5)
    expect(starMagnitudeLabelCutoff(2.75)).toBeGreaterThan(2.9)
    expect(shouldShowStarName(1, 2, false)).toBe(false)
    expect(shouldShowStarName(1, 1.2, false)).toBe(true)
    expect(shouldShowStarName(2.75, 2.8, false)).toBe(true)
    expect(shouldShowStarName(1, 99, true)).toBe(true)
  })
})