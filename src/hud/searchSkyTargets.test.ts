import { describe, expect, it } from 'vitest'
import type { SkyTarget } from '../types'
import { searchSkyTargets } from './searchSkyTargets'

function target(partial: Partial<SkyTarget> & Pick<SkyTarget, 'id' | 'label'>): SkyTarget {
  return {
    kind: 'star',
    azimuthDeg: 0,
    elevationDeg: 45,
    ...partial,
  }
}

describe('searchSkyTargets', () => {
  const catalog = [
    target({ id: 'star-1', label: 'Sirius', note: 'HIP 32349' }),
    target({ id: 'planet-mars', kind: 'planet', label: 'Mars' }),
    target({ id: 'const-label-orion', kind: 'constellation', label: 'Orion' }),
  ]

  it('returns prefix matches sorted by score', () => {
    const hits = searchSkyTargets(catalog, 'mar')
    expect(hits.map((t) => t.label)).toEqual(['Mars'])
  })

  it('finds constellation by name', () => {
    const hits = searchSkyTargets(catalog, 'ori')
    expect(hits[0]?.label).toBe('Orion')
  })
})