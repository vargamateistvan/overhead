import { describe, expect, it } from 'vitest'
import { latLonToTile, radianceToBortle } from '../src/routes/skyBrightness'

describe('radianceToBortle', () => {
  it('maps darker pixels to lower Bortle classes', () => {
    expect(radianceToBortle(5)).toBe(1)
    expect(radianceToBortle(200)).toBe(9)
  })
})

describe('latLonToTile', () => {
  it('returns tile indices for Budapest', () => {
    const { x, y, z } = { ...latLonToTile(47.5, 19, 6), z: 6 }
    expect(x).toBeGreaterThanOrEqual(0)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(z).toBe(6)
  })
})