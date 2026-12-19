import { describe, expect, it } from 'vitest'
import { migrateSettings, parseAppSettings, defaultAppSettings, SETTINGS_VERSION } from './appSettings'

describe('appSettings migration', () => {
  it('migrates v1 layers to v2 with new defaults on', () => {
    const parsed = migrateSettings({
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
    expect(parsed?.v).toBe(SETTINGS_VERSION)
    expect(parsed?.layers.milkyWay).toBe(true)
    expect(parsed?.layers.comets).toBe(true)
    expect(parsed?.layers.constellations).toBe(false)
  })

  it('round-trips v2 settings', () => {
    const settings = defaultAppSettings()
    const parsed = parseAppSettings(JSON.stringify(settings))
    expect(parsed?.layers).toEqual(settings.layers)
    expect(parsed?.v).toBe(SETTINGS_VERSION)
  })

  it('rejects corrupt JSON', () => {
    expect(parseAppSettings('{not json')).toBeNull()
  })

  it('rejects unknown schema version', () => {
    expect(
      migrateSettings({
        v: 99,
        live: true,
        hudHidden: false,
        viewMode: 'overhead',
        satelliteFilter: 'primary',
        manualHeading: 0,
        layers: defaultAppSettings().layers,
      }),
    ).toBeNull()
  })

  it('migrates v1 when new layer keys are absent', () => {
    const parsed = migrateSettings({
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
        constellations: true,
        planets: true,
        satellites: true,
      },
    })
    expect(parsed?.layers.milkyWay).toBe(true)
    expect(parsed?.layers.meteors).toBe(true)
  })

  it('rejects v2 missing a layer key', () => {
    const layers = { ...defaultAppSettings().layers }
    delete (layers as Partial<typeof layers>).comets
    expect(
      migrateSettings({
        v: 2,
        live: true,
        hudHidden: false,
        nightVision: false,
        viewMode: 'overhead',
        satelliteFilter: 'primary',
        manualHeading: 0,
        layers,
      }),
    ).toBeNull()
  })
})