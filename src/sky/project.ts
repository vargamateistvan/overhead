import { HORIZON_R } from './constants'

const DEG = Math.PI / 180
const EARTH_RADIUS_M = 6_371_000
const FT_TO_M = 0.3048

export type AltFilter = 'all' | 'low' | 'mid' | 'high'

export function altAzToSvg(azimuthDeg: number, elevationDeg: number): { x: number; y: number } {
  const clampedEl = Math.max(0, Math.min(90, elevationDeg))
  const r = ((90 - clampedEl) / 90) * HORIZON_R
  const az = azimuthDeg * DEG
  const x = r * Math.sin(az)
  const y = -r * Math.cos(az)
  return { x, y }
}

export function isAboveHorizon(elevationDeg: number): boolean {
  return elevationDeg > 0
}

export function haversineDistanceM(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
): number {
  const lat1 = lat1Deg * DEG
  const lat2 = lat2Deg * DEG
  const dLat = lat2 - lat1
  const dLon = (lon2Deg - lon1Deg) * DEG
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))
}

export function initialBearingDeg(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
): number {
  const lat1 = lat1Deg * DEG
  const lat2 = lat2Deg * DEG
  const dLon = (lon2Deg - lon1Deg) * DEG
  const y = Math.sin(dLon) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon)
  return (Math.atan2(y, x) / DEG + 360) % 360
}

export function aircraftElevationDeg(
  observerAltM: number,
  aircraftAltFt: number,
  horizontalDistanceM: number,
): number {
  if (horizontalDistanceM < 1) return 90
  const acAltM = aircraftAltFt * FT_TO_M
  const dv = acAltM - observerAltM
  return (Math.atan2(dv, horizontalDistanceM) / DEG)
}

export function matchesAltFilter(altFt: number, filter: AltFilter): boolean {
  if (filter === 'low') return altFt < 5000
  if (filter === 'mid') return altFt >= 5000 && altFt <= 20_000
  if (filter === 'high') return altFt > 20_000
  return true
}

export function formatAzEl(azimuthDeg: number, elevationDeg: number): string {
  const card = bearingToCardinal(azimuthDeg)
  return `${azimuthDeg.toFixed(0).padStart(3, '0')}° ${card} · ${elevationDeg.toFixed(0)}°`
}

function bearingToCardinal(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  const idx = Math.round(deg / 22.5) % 16
  return dirs[idx] ?? 'N'
}

/** Place aircraft callsign lines inside the dome, including near the horizon ring. */
export function aircraftDomeLabelPos(
  x: number,
  y: number,
): {
  line1: { x: number; y: number }
  line2: { x: number; y: number }
  textAnchor: 'start' | 'middle' | 'end'
} {
  const dist = Math.hypot(x, y)
  if (dist < HORIZON_R * 0.55) {
    const textAnchor: 'start' | 'end' = x < -36 ? 'end' : 'start'
    const dx = textAnchor === 'end' ? -16 : 16
    return {
      line1: { x: x + dx, y: y - 10 },
      line2: { x: x + dx, y: y + 3 },
      textAnchor,
    }
  }

  const ux = -x / (dist || 1)
  const uy = -y / (dist || 1)
  const inset = 24
  const cx = x + ux * inset
  const cy = y + uy * inset
  const tangential = Math.abs(x) > Math.abs(y)
  if (tangential) {
    const textAnchor: 'start' | 'end' = x > 0 ? 'end' : 'start'
    const nudge = textAnchor === 'end' ? -6 : 6
    return {
      line1: { x: cx + nudge, y: cy - 8 },
      line2: { x: cx + nudge, y: cy + 5 },
      textAnchor,
    }
  }
  return {
    line1: { x: cx, y: cy - 10 },
    line2: { x: cx, y: cy + 4 },
    textAnchor: 'middle',
  }
}

/** Rotate horizon azimuth so `headingDeg` points to top of screen (overhead mode). */
export function rotateAzimuthForHeading(azimuthDeg: number, headingDeg: number): number {
  return (azimuthDeg - headingDeg + 360) % 360
}

/**
 * Aim mode: map sky point relative to phone boresight (az/el in degrees).
 * Centers the view on boresightAz/boresightEl.
 */
export function aimProject(
  azimuthDeg: number,
  elevationDeg: number,
  boresightAzDeg: number,
  boresightElDeg: number,
): { x: number; y: number; visible: boolean } {
  const dAz = ((azimuthDeg - boresightAzDeg + 540) % 360) - 180
  const dEl = elevationDeg - boresightElDeg
  const sep = angularSeparationDeg(dAz, dEl)
  if (sep > 90 || elevationDeg <= 0) return { x: 0, y: 0, visible: false }
  const r = (sep / 90) * HORIZON_R
  const az = Math.atan2(dAz * DEG, dEl * DEG + 1e-6)
  const x = r * Math.sin(az)
  const y = -r * Math.cos(az)
  return { x, y, visible: true }
}

function angularSeparationDeg(dAzDeg: number, dElDeg: number): number {
  return Math.sqrt(dAzDeg * dAzDeg + dElDeg * dElDeg)
}