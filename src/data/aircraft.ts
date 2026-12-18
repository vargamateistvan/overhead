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

  let res: Response
  try {
    res = await fetch(url.toString())
  } catch {
    return { aircraft: [], status: 'error', message: 'Proxy unreachable' }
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
    return { aircraft: [], status: 'error', message: `Feed HTTP ${res.status}` }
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