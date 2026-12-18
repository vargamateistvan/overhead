import { describe, expect, it } from 'vitest'
import { formatConditionsLine } from './observingConditions'

describe('formatConditionsLine', () => {
  it('describes day and night cloud cover', () => {
    expect(
      formatConditionsLine({
        cloudCoverPct: 10,
        visibilityM: 10000,
        isDay: false,
        fetchedAt: '',
      }),
    ).toBe('Clear skies — good for stars')
    expect(
      formatConditionsLine({
        cloudCoverPct: 50,
        visibilityM: null,
        isDay: true,
        fetchedAt: '',
      }),
    ).toBe('Daylight — sky map for planning')
  })
})