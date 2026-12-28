import { describe, expect, it } from 'vitest'
import { openSkyBBox, openSkyStatesToAdsbJson, openSkyStatesUrl } from '../src/opensky'

describe('openSkyBBox', () => {
  it('expands ~50 nm around Budapest', () => {
    const box = openSkyBBox(47.5, 19.03, 50)
    expect(box.lamin).toBeLessThan(47.5)
    expect(box.lamax).toBeGreaterThan(47.5)
    expect(box.lomin).toBeLessThan(19.03)
    expect(box.lomax).toBeGreaterThan(19.03)
  })
})

describe('openSkyStatesUrl', () => {
  it('includes bbox query params', () => {
    const url = openSkyStatesUrl(47.5, 19.03, 50)
    expect(url).toContain('opensky-network.org')
    expect(url).toContain('lamin=')
    expect(url).toContain('lomax=')
  })
})

describe('openSkyStatesToAdsbJson', () => {
  it('maps vectors to adsb ac entries with altitude in feet', () => {
    const raw = JSON.stringify({
      states: [
        [
          '471f58',
          'WMT5PP  ',
          'Hungary',
          1,
          1,
          19.336,
          47.2718,
          10363.2,
          false,
          100,
          293.65,
          0,
          null,
          10332.72,
          '2660',
          false,
          0,
        ],
      ],
    })
    const out = openSkyStatesToAdsbJson(raw)
    expect(out).not.toBeNull()
    const parsed = JSON.parse(out!) as { ac: { hex: string; alt_baro: number; gs?: number }[] }
    expect(parsed.ac).toHaveLength(1)
    expect(parsed.ac[0].hex).toBe('471f58')
    expect(parsed.ac[0].alt_baro).toBeCloseTo(10363.2 / 0.3048, 0)
    expect(parsed.ac[0].gs).toBeCloseTo(100 * 1.943_844_492_440_6, 1)
  })

  it('skips on-ground aircraft', () => {
    const raw = JSON.stringify({
      states: [['471daf', 'WZZ543', 'HU', 1, 1, 19.4, 47.35, null, true, 0, 0, 0, null, null, null, false, 0]],
    })
    const out = openSkyStatesToAdsbJson(raw)
    const parsed = JSON.parse(out!) as { ac: unknown[] }
    expect(parsed.ac).toHaveLength(0)
  })
})