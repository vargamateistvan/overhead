export type SkyKind =
  | 'aircraft'
  | 'star'
  | 'constellation'
  | 'planet'
  | 'satellite'
  | 'sun'
  | 'moon'
  | 'meteor'
  | 'comet'

export type LayerKey =
  | 'aircraft'
  | 'stars'
  | 'constellations'
  | 'planets'
  | 'satellites'
  | 'milkyWay'
  | 'meteors'
  | 'comets'

/** Which satellite tiers to draw when the satellites layer is on. */
export type SatelliteTierFilter = 'all' | 'primary' | 'minor'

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
  /** 0–1 of the disk lit (moon & inner planets). */
  phaseFraction?: number
  /** True = waxing (evening crescent / growing), false = waning. */
  waxing?: boolean
  /** Saturn ring opening angle (degrees), when applicable. */
  ringTiltDeg?: number
  /** Human-readable phase label (e.g. Waxing gibbous). */
  phaseLabel?: string
  /** Short overview for the inspector. */
  description?: string
  /** Extra inspector rows (type, distance, etc.). */
  details?: { label: string; value: string }[]
  /** Hipparcos id for bright stars (SIMBAD lookup). */
  hip?: number
  /** Visual magnitude (stars, etc.). */
  magnitude?: number
  /** Aircraft track on map (deg, 0=north). */
  headingDeg?: number
  altFt?: number
  speedKt?: number
  /** Satellites: bright / station tier (vs bulk TLE “small” tier). */
  satelliteLabeled?: boolean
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
  milkyWay: boolean
  meteors: boolean
  comets: boolean
}