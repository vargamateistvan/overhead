import type { AppLayers, SatelliteTierFilter, ViewMode } from '../types'
import { clampDomeZoom, DOME_ZOOM_DEFAULT } from '../sky/domeZoom'

export const APP_SETTINGS_KEY = 'overhead.settings'

/** Bump when adding persisted fields; add a migrate step from SETTINGS_VERSION - 1. */
export const SETTINGS_VERSION = 2 as const

export type StoredAppSettings = {
  v: typeof SETTINGS_VERSION
  live: boolean
  pausedAt?: string
  hudHidden: boolean
  nightVision: boolean
  viewMode: ViewMode
  layers: AppLayers
  satelliteFilter: SatelliteTierFilter
  manualHeading: number
  domeZoom?: number
}

export const DEFAULT_LAYERS: AppLayers = {
  aircraft: true,
  stars: true,
  constellations: true,
  planets: true,
  satellites: true,
  milkyWay: true,
  meteors: true,
  comets: true,
}

const LAYER_KEYS: (keyof AppLayers)[] = [
  'aircraft',
  'stars',
  'constellations',
  'planets',
  'satellites',
  'milkyWay',
  'meteors',
  'comets',
]

const SATELLITE_FILTERS: SatelliteTierFilter[] = ['all', 'primary', 'minor']
const VIEW_MODES: ViewMode[] = ['overhead', 'aim']

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function readLayersStrict(raw: unknown): AppLayers | null {
  if (!isRecord(raw)) return null
  const layers = {} as AppLayers
  for (const key of LAYER_KEYS) {
    if (typeof raw[key] !== 'boolean') return null
    layers[key] = raw[key]
  }
  return layers
}

function readLayersMigrateV1(raw: unknown): AppLayers | null {
  if (!isRecord(raw)) return null
  const strict = readLayersStrict({
    ...raw,
    milkyWay: typeof raw.milkyWay === 'boolean' ? raw.milkyWay : true,
    meteors: typeof raw.meteors === 'boolean' ? raw.meteors : true,
    comets: typeof raw.comets === 'boolean' ? raw.comets : true,
  })
  if (!strict) return null
  const core: (keyof AppLayers)[] = ['aircraft', 'stars', 'constellations', 'planets', 'satellites']
  for (const key of core) {
    if (typeof raw[key] !== 'boolean') return null
  }
  return strict
}

type SettingsCore = Omit<StoredAppSettings, 'v' | 'layers'>

function readSettingsCore(data: Record<string, unknown>): SettingsCore | null {
  if (typeof data.live !== 'boolean') return null
  if (typeof data.hudHidden !== 'boolean') return null
  const nightVision = typeof data.nightVision === 'boolean' ? data.nightVision : false
  if (typeof data.viewMode !== 'string' || !VIEW_MODES.includes(data.viewMode as ViewMode)) {
    return null
  }
  if (
    typeof data.satelliteFilter !== 'string' ||
    !SATELLITE_FILTERS.includes(data.satelliteFilter as SatelliteTierFilter)
  ) {
    return null
  }
  const manualHeading =
    typeof data.manualHeading === 'number' && Number.isFinite(data.manualHeading)
      ? ((data.manualHeading % 360) + 360) % 360
      : 0
  const domeZoom =
    typeof data.domeZoom === 'number' && Number.isFinite(data.domeZoom)
      ? clampDomeZoom(data.domeZoom)
      : DOME_ZOOM_DEFAULT
  let pausedAt: string | undefined
  if (data.pausedAt !== undefined) {
    if (typeof data.pausedAt !== 'string' || !Number.isFinite(Date.parse(data.pausedAt))) {
      return null
    }
    pausedAt = data.pausedAt
  }
  return {
    live: data.live,
    pausedAt,
    hudHidden: data.hudHidden,
    nightVision,
    viewMode: data.viewMode as ViewMode,
    satelliteFilter: data.satelliteFilter as SatelliteTierFilter,
    manualHeading,
    domeZoom,
  }
}

function migrateFromV1(data: Record<string, unknown>): StoredAppSettings | null {
  const core = readSettingsCore(data)
  if (!core) return null
  const layers = readLayersMigrateV1(data.layers)
  if (!layers) return null
  return { v: SETTINGS_VERSION, ...core, layers }
}

function parseV2(data: Record<string, unknown>): StoredAppSettings | null {
  const core = readSettingsCore(data)
  if (!core) return null
  const layers = readLayersStrict(data.layers)
  if (!layers) return null
  return { v: SETTINGS_VERSION, ...core, layers }
}

/** Parse localStorage JSON; migrates older `v` when supported. */
export function migrateSettings(data: unknown): StoredAppSettings | null {
  if (!isRecord(data)) return null
  const version = data.v
  if (version === 1) return migrateFromV1(data)
  if (version === SETTINGS_VERSION) return parseV2(data)
  return null
}

export function parseAppSettings(raw: string): StoredAppSettings | null {
  try {
    return migrateSettings(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function loadAppSettings(): StoredAppSettings | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(APP_SETTINGS_KEY)
  if (!raw) return null
  return parseAppSettings(raw)
}

export function saveAppSettings(settings: StoredAppSettings): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(
    APP_SETTINGS_KEY,
    JSON.stringify({ ...settings, v: SETTINGS_VERSION }),
  )
}

export function defaultAppSettings(): StoredAppSettings {
  return {
    v: SETTINGS_VERSION,
    live: true,
    hudHidden: false,
    nightVision: false,
    viewMode: 'overhead',
    layers: { ...DEFAULT_LAYERS },
    satelliteFilter: 'primary',
    manualHeading: 0,
  }
}