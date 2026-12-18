export type SkyKind = 'aircraft' | 'star' | 'planet' | 'satellite' | 'sun' | 'moon'

export type LayerKey = 'aircraft' | 'stars' | 'constellations' | 'planets' | 'satellites'

export interface Observer {
  lat: number
  lon: number
  altM: number
}

export interface PlaceInfo {
  label: string
  timezone?: string
}

export interface SkyTarget {
  id: string
  kind: SkyKind
  label: string
  azimuthDeg: number
  elevationDeg: number
  subtitle?: string
  badge?: string
  m1Label?: string
  m1Val?: string
  m2Label?: string
  m2Val?: string
  note?: string
  /** Aircraft track on map (deg, 0=north). */
  headingDeg?: number
  altFt?: number
  speedKt?: number
}

export interface AircraftState {
  hex: string
  callsign: string
  lat: number
  lon: number
  altFt: number
  speedKt?: number
  trackDeg?: number
  model?: string
  registration?: string
  azimuthDeg: number
  elevationDeg: number
}

export type ViewMode = 'overhead' | 'aim'

export interface AppLayers {
  aircraft: boolean
  stars: boolean
  constellations: boolean
  planets: boolean
  satellites: boolean
}