import { describe, expect, it } from 'vitest'
import { clampDomeZoom, scaleDomeZoom, stepDomeZoom } from './domeZoom'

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
})