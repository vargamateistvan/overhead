import type { AircraftState, Observer } from '../types'
import {
  aircraftElevationDeg,
  haversineDistanceM,
  initialBearingDeg,
} from '../sky/project'

type AdsbAc = {
  hex: string
  flight?: string
  lat?: number
  lon?: number
  alt_baro?: number | 'ground'
  gs?: number
  track?: number
  t?: string
  r?: string
}

type AdsbResponse = { ac?: AdsbAc[]; msg?: string; now?: number }

import { proxyBaseUrl } from './proxyBase'

/** Poll radius — smaller than API max so the dome stays readable. */
export const AIRCRAFT_FETCH_RADIUS_NM = 50
/** Skip faint horizon clutter (still above 0° geometrically). */
export const AIRCRAFT_MIN_ELEVATION_DEG = 8
/** Max plane glyphs on the dome at once. */
export const AIRCRAFT_MAX_DISPLAY = 30

export type AircraftFeedStatus = 'idle' | 'loading' | 'ok' | 'limited' | 'error'

export function prioritizeAircraftForDome(
  aircraft: AircraftState[],
  pinHexes: string[] = [],
): AircraftState[] {
  const eligible = aircraft.filter((a) => a.elevationDeg >= AIRCRAFT_MIN_ELEVATION_DEG)
  eligible.sort(
    (a, b) => b.elevationDeg - a.elevationDeg || a.altFt - b.altFt,
  )
  const out = eligible.slice(0, AIRCRAFT_MAX_DISPLAY)
  const seen = new Set(out.map((a) => a.hex.toLowerCase()))
  for (const raw of pinHexes) {
    const hex = raw.toLowerCase()
    if (seen.has(hex)) continue
    const ac = aircraft.find((a) => a.hex.toLowerCase() === hex)
    if (ac && ac.elevationDeg >= AIRCRAFT_MIN_ELEVATION_DEG) {
      out.push(ac)
      seen.add(hex)
    }
  }
  return out
}

export function aircraftCallsign(ac: AircraftState): string {
  const cs = ac.callsign?.trim()
  return cs || ac.hex.toUpperCase()
}

export function aircraftSubtitle(ac: AircraftState): string {
  const parts = [ac.model, ac.registration].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : 'Aircraft'
}

export function aircraftSpeedLabel(speedKt: number | undefined): string {
  return speedKt != null && Number.isFinite(speedKt) ? `${Math.round(speedKt)} kt` : '—'
}

/** ICAO designator prefixes for wide-body / heavy jets. */
const HEAVY_TYPE_PREFIXES = [
  'A388',
  'A359',
  'A35K',
  'A346',
  'A343',
  'A332',
  'A333',
  'B748',
  'B744',
  'B77',
  'B78',
  'B74',
  'A124',
  'A225',
  'A330',
  'B763',
  'B764',
] as const

/** Light GA, turboprops, and regional props. */
const LIGHT_TYPE_PREFIXES = [
  'C172',
  'C182',
  'C208',
  'C150',
  'C152',
  'P28',
  'PA28',
  'PA32',
  'DA40',
  'DA42',
  'DA62',
  'BE20',
  'BE30',
  'BE35',
  'BE36',
  'PC12',
  'SR22',
  'TBM',
  'SF50',
  'M20',
  'DV20',
  'DH8',
  'AT72',
  'AT75',
  'AT76',
  'SF34',
  'AN2',
  'LJ',
  'C510',
  'C525',
  'C56',
] as const

/**
 * Dome glyph scale (~0.65–1.45) from ICAO type code, with altitude fallback when type is unknown.
 */
export function aircraftDisplayScale(model?: string, altFt?: number): number {
  const raw = model?.trim().toUpperCase() ?? ''
  const code = raw.replace(/^A:/, '')

  if (code) {
    for (const p of HEAVY_TYPE_PREFIXES) {
      if (code.startsWith(p)) return 1.4
    }
    for (const p of LIGHT_TYPE_PREFIXES) {
      if (code.startsWith(p)) return 0.72
    }
    if (/^GLF|^GAL|^CL3|^CL6|^FA[0-9]|^E55|^E50/.test(code)) return 0.88
    if (/^B7[3-9]|^B38|^A3[12]|^A21|^A220|^E75|^E19|^BCS|^CRJ|^E17/.test(code)) return 1.05
  }

  if (altFt != null && Number.isFinite(altFt)) {
    if (altFt < 6000) return 0.78
    if (altFt > 30_000) return 1.12
  }

  return 1
}

/** Top-down aircraft silhouette in local coords (nose toward -Y). */
export const AIRCRAFT_GLYPH_PATH =
  'M 0,-12 L 1.8,-4 L 11,3 L 11,5 L 1.8,2 L 1.5,8 L 5,11 L 5,12.5 L 0,11 L -5,12.5 L -5,11 L -1.5,8 L -1.8,2 L -11,5 L -11,3 L -1.8,-4 Z'

export async function fetchAircraft(
  observer: Observer,
  distNm = AIRCRAFT_FETCH_RADIUS_NM,
  pinHexes: string[] = [],
): Promise<{ aircraft: AircraftState[]; status: AircraftFeedStatus; message?: string }> {
  const proxy = proxyBaseUrl()
  if (!proxy) {
    return { aircraft: [], status: 'error', message: 'Set VITE_ADSB_PROXY to your Worker URL' }
  }

  const url = new URL('/aircraft', `${proxy}/`)
  url.searchParams.set('lat', observer.lat.toFixed(4))
  url.searchParams.set('lon', observer.lon.toFixed(4))
  url.searchParams.set('dist', String(distNm))

  const fetchFeed = (feedUrl: string) => fetch(feedUrl)
  const lolUrl = `https://api.adsb.lol/v2/lat/${observer.lat}/lon/${observer.lon}/dist/${distNm}`
  const corsRelayUrl = `https://proxy.cors.dev/${lolUrl}`

  let res: Response
  try {
    res = await fetchFeed(url.toString())
    if (import.meta.env.DEV && !res.ok) {
      const local = new URL('/aircraft', window.location.origin)
      local.searchParams.set('lat', observer.lat.toFixed(4))
      local.searchParams.set('lon', observer.lon.toFixed(4))
      local.searchParams.set('dist', String(distNm))
      const fallback = await fetchFeed(local.toString())
      if (fallback.ok) res = fallback
    }
    if (!res.ok) {
      const relay = await fetchFeed(corsRelayUrl)
      if (relay.ok) res = relay
    }
  } catch {
    try {
      res = await fetchFeed(corsRelayUrl)
    } catch {
      return { aircraft: [], status: 'error', message: 'Proxy unreachable' }
    }
  }

  if (res.status === 429) {
    const retry = res.headers.get('Retry-After')
    const hint = 'adsb.lol rate limit — worker needs ADSB_LOL_API_KEY or wait'
    return {
      aircraft: [],
      status: 'limited',
      message: retry ? `${hint} (retry ${retry}s)` : hint,
    }
  }

  if (!res.ok) {
    let message = `Feed HTTP ${res.status}`
    try {
      const err = (await res.json()) as {
        detail?: string
        lol_status?: number
        fi_status?: number
        opensky_status?: number
      }
      if (typeof err.detail === 'string') message = err.detail
      else if (err.lol_status === 403) {
        message =
          'adsb.lol blocked on worker — refresh ADSB_LOL_API_KEY (GitHub: Refresh adsb.lol API key)'
      } else if (err.lol_status === 401) {
        message = 'adsb.lol API key invalid on proxy — refresh ADSB_LOL_API_KEY'
      }
    } catch {
      /* non-JSON error body */
    }
    return { aircraft: [], status: 'error', message }
  }

  const data = (await res.json()) as AdsbResponse
  const list = data.ac ?? []
  const aircraft: AircraftState[] = []

  for (const ac of list) {
    if (ac.lat == null || ac.lon == null) continue
    const altRaw = ac.alt_baro
    if (altRaw === 'ground' || altRaw == null) continue
    const altFt = Number(altRaw)
    if (!Number.isFinite(altFt)) continue

    const distM = haversineDistanceM(observer.lat, observer.lon, ac.lat, ac.lon)
    const az = initialBearingDeg(observer.lat, observer.lon, ac.lat, ac.lon)
    const el = aircraftElevationDeg(observer.altM, altFt, distM)
    if (el <= 0) continue

    const callsign = (ac.flight ?? '').trim() || ac.hex.toUpperCase()
    const speedKt =
      ac.gs != null && Number.isFinite(Number(ac.gs)) ? Number(ac.gs) : undefined
    const trackDeg =
      ac.track != null && Number.isFinite(Number(ac.track)) ? Number(ac.track) : undefined
    aircraft.push({
      hex: ac.hex,
      callsign,
      lat: ac.lat,
      lon: ac.lon,
      altFt,
      speedKt,
      trackDeg,
      model: ac.t?.trim() || undefined,
      registration: ac.r?.trim() || undefined,
      azimuthDeg: az,
      elevationDeg: el,
    })
  }

  return { aircraft: prioritizeAircraftForDome(aircraft, pinHexes), status: 'ok' }
}