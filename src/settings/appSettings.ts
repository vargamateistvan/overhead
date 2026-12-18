import type { AppLayers, SatelliteTierFilter, ViewMode } from '../types'
import { clampDomeZoom, DOME_ZOOM_DEFAULT } from '../sky/domeZoom'

export const APP_SETTINGS_KEY = 'overhead.settings'

export type StoredAppSettings = {
  v: 1
  live: boolean
  pausedAt?: string
  hudHidden: boolean
  /** Dim red UI for dark-adapted observing. */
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
}

const SATELLITE_FILTERS: SatelliteTierFilter[] = ['all', 'primary', 'minor']
const VIEW_MODES: ViewMode[] = ['overhead', 'aim']

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function readLayers(raw: unknown): AppLayers | null {
  if (!isRecord(raw)) return null
  const keys: (keyof AppLayers)[] = [
    'aircraft',
    'stars',
    'constellations',
    'planets',
    'satellites',
  ]
  const layers = {} as AppLayers
  for (const key of keys) {
    if (typeof raw[key] !== 'boolean') return null
    layers[key] = raw[key]
  }
  return layers
}

export function parseAppSettings(raw: string): StoredAppSettings | null {
  try {
    const data = JSON.parse(raw) as unknown
    if (!isRecord(data) || data.v !== 1) return null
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
    const layers = readLayers(data.layers)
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
      v: 1,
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
    v: 1,
    live: true,
    hudHidden: false,
    nightVision: false,
    viewMode: 'overhead',
    layers: { ...DEFAULT_LAYERS },
    satelliteFilter: 'primary',
    manualHeading: 0,
  }
}