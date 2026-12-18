export const DOME_ZOOM_MIN = 0.85
export const DOME_ZOOM_MAX = 2.75
export const DOME_ZOOM_DEFAULT = 1

export function clampDomeZoom(value: number): number {
  if (!Number.isFinite(value)) return DOME_ZOOM_DEFAULT
  return Math.min(DOME_ZOOM_MAX, Math.max(DOME_ZOOM_MIN, value))
}

export function stepDomeZoom(current: number, delta: number): number {
  return clampDomeZoom(Math.round((current + delta) * 100) / 100)
}

export function scaleDomeZoom(current: number, factor: number): number {
  return clampDomeZoom(Math.round(current * factor * 100) / 100)
}