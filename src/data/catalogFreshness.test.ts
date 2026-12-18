import { describe, expect, it } from 'vitest'
import { catalogAgeHours, formatCatalogAgeLine, isCatalogStale } from './catalogFreshness'

describe('catalogFreshness', () => {
  const now = Date.parse('2026-01-02T12:00:00.000Z')

  it('computes age in hours', () => {
    expect(catalogAgeHours('2026-01-02T06:00:00.000Z', now)).toBe(6)
  })

  it('marks stale after threshold', () => {
    expect(isCatalogStale('2025-12-31T12:00:00.000Z', 36, now)).toBe(true)
    expect(isCatalogStale('2026-01-02T06:00:00.000Z', 36, now)).toBe(false)
  })

  it('formats relative age and stale warning', () => {
    expect(formatCatalogAgeLine('2026-01-02T08:00:00.000Z', now)).toBe('4h old')
    expect(formatCatalogAgeLine('2025-12-31T12:00:00.000Z', now)).toBe(
      'Satellite catalog outdated — orbits may be off',
    )
  })
})