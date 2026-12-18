import { describe, expect, it } from 'vitest'
import { parseSimbadStarInfo, simbadUrl } from '../src/routes/starInfo'

describe('parseSimbadStarInfo', () => {
  it('extracts typed fields from SIMBAD JSON nodes', () => {
    const parsed = parseSimbadStarInfo(
      {
        main_id: { value: '* alf CMa' },
        OTYPE: { value: 'Star' },
        SP_TYPE: { value: 'A1V' },
        FLUX_V: { value: -1.46 },
        PLX_VALUE: { value: 379.21 },
      },
      '2026-01-01T00:00:00.000Z',
    )
    expect(parsed?.mainId).toBe('* alf CMa')
    expect(parsed?.objectType).toBe('Star')
    expect(parsed?.spectralType).toBe('A1V')
    expect(parsed?.distanceLy).toBeGreaterThan(0)
  })
})

describe('simbadUrl', () => {
  it('targets HIP identifier', () => {
    expect(simbadUrl(32349)).toContain('HIP')
  })
})