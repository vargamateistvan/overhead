import type { Observer } from '../types'

export const HORIZON_SECTORS = 16
export const HORIZON_MASK_KEY = 'overhead.horizonMask'

export type HorizonMask = number[]

export function defaultHorizonMask(): HorizonMask {
  return Array.from({ length: HORIZON_SECTORS }, () => 0)
}

export function observerMaskKey(observer: Observer): string {
  return `${observer.lat.toFixed(2)},${observer.lon.toFixed(2)}`
}

export function loadHorizonMask(observer: Observer | null): HorizonMask {
  if (typeof window === 'undefined' || !observer) return defaultHorizonMask()
  try {
    const raw = localStorage.getItem(HORIZON_MASK_KEY)
    if (!raw) return defaultHorizonMask()
    const data = JSON.parse(raw) as Record<string, unknown>
    const entry = data[observerMaskKey(observer)]
    if (!Array.isArray(entry) || entry.length !== HORIZON_SECTORS) return defaultHorizonMask()
    return entry.map((v) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.min(40, Math.max(0, v)) : 0,
    )
  } catch {
    return defaultHorizonMask()
  }
}

export function saveHorizonMask(observer: Observer, mask: HorizonMask): void {
  if (typeof window === 'undefined') return
  const clamped = mask.map((v) => Math.min(40, Math.max(0, v)))
  let data: Record<string, number[]> = {}
  try {
    const raw = localStorage.getItem(HORIZON_MASK_KEY)
    if (raw) data = JSON.parse(raw) as Record<string, number[]>
  } catch {
  }
  data[observerMaskKey(observer)] = clamped
  localStorage.setItem(HORIZON_MASK_KEY, JSON.stringify(data))
}

export function sectorIndex(azimuthDeg: number): number {
  const a = ((azimuthDeg % 360) + 360) % 360
  return Math.floor(a / (360 / HORIZON_SECTORS)) % HORIZON_SECTORS
}

export function horizonLimitDeg(mask: HorizonMask, azimuthDeg: number): number {
  return mask[sectorIndex(azimuthDeg)] ?? 0
}

export function isBlockedByHorizon(
  mask: HorizonMask,
  azimuthDeg: number,
  elevationDeg: number,
): boolean {
  return elevationDeg < horizonLimitDeg(mask, azimuthDeg)
}

export function horizonMaskPolygonPoints(mask: HorizonMask): { az: number; el: number }[] {
  const pts: { az: number; el: number }[] = [{ az: 0, el: 90 }]
  for (let i = 0; i < HORIZON_SECTORS; i++) {
    const az = (i + 0.5) * (360 / HORIZON_SECTORS)
    pts.push({ az, el: mask[i] })
  }
  pts.push({ az: 360, el: mask[0] })
  return pts
}