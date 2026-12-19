import { describe, expect, it } from 'vitest'
import { parseAppSettings, defaultAppSettings } from './appSettings'

describe('appSettings v2 migration', () => {
  it('migrates v1 layers to v2 with new defaults on', () => {
    const raw = JSON.stringify({
      v: 1,
      live: true,
      hudHidden: false,
      nightVision: false,
      viewMode: 'overhead',
      satelliteFilter: 'primary',
      manualHeading: 0,
      layers: {
        aircraft: true,
        stars: true,
        constellations: false,
        planets: true,
        satellites: true,
      },
    })
    const parsed = parseAppSettings(raw)
    expect(parsed?.v).toBe(2)
    expect(parsed?.layers.milkyWay).toBe(true)
    expect(parsed?.layers.comets).toBe(true)
    expect(parsed?.layers.constellations).toBe(false)
  })

  it('round-trips v2 settings', () => {
    const settings = defaultAppSettings()
    const parsed = parseAppSettings(JSON.stringify(settings))
    expect(parsed?.layers).toEqual(settings.layers)
    expect(parsed?.v).toBe(2)
  })
})