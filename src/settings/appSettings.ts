import type { AppLayers, SatelliteTierFilter, ViewMode } from '../types'
import { clampDomeZoom, DOME_ZOOM_DEFAULT } from '../sky/domeZoom'

export const APP_SETTINGS_KEY = 'overhead.settings'

export type StoredAppSettings = {
  v: 2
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

const SATELLITE_FILTERS: SatelliteTierFilter[] = ['all', 'primary', 'minor']
const VIEW_MODES: ViewMode[] = ['overhead', 'aim']

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function readLayers(raw: unknown, migrateFromV1 = false): AppLayers | null {
  if (!isRecord(raw)) return null
  const core: (keyof AppLayers)[] = ['aircraft', 'stars', 'constellations', 'planets', 'satellites']
  const layers = {} as AppLayers
  for (const key of core) {
    if (typeof raw[key] !== 'boolean') return null
    layers[key] = raw[key]
  }
  for (const key of ['milkyWay', 'meteors', 'comets'] as const) {
    if (typeof raw[key] === 'boolean') layers[key] = raw[key]
    else layers[key] = migrateFromV1 ? true : false
  }
  if (!migrateFromV1 && (typeof raw.milkyWay !== 'boolean' || typeof raw.meteors !== 'boolean' || typeof raw.comets !== 'boolean')) {
    return null
  }
  return layers
}

function migrateV1(data: Record<string, unknown>): StoredAppSettings | null {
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
  const layers = readLayers(data.layers, true)
  if (!layers) return null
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
    v: 2,
    live: data.live,
    pausedAt,
    hudHidden: data.hudHidden,
    nightVision,
    viewMode: data.viewMode as ViewMode,
    layers,
    satelliteFilter: data.satelliteFilter as SatelliteTierFilter,
    manualHeading,
    domeZoom,
  }
}

function parseV2(data: Record<string, unknown>): StoredAppSettings | null {
  const base = migrateV1(data)
  if (!base) return null
  const layers = readLayers(data.layers, false)
  if (!layers) return null
  return { ...base, v: 2, layers }
}

export function parseAppSettings(raw: string): StoredAppSettings | null {
  try {
    const data = JSON.parse(raw) as unknown
    if (!isRecord(data)) return null
    if (data.v === 1) return migrateV1(data)
    if (data.v === 2) return parseV2(data)
    return null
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
  localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings))
}

export function defaultAppSettings(): StoredAppSettings {
  return {
    v: 2,
    live: true,
    hudHidden: false,
    nightVision: false,
    viewMode: 'overhead',
    layers: { ...DEFAULT_LAYERS },
    satelliteFilter: 'primary',
    manualHeading: 0,
  }
}