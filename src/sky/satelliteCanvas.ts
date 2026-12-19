import type { SkyTarget } from '../types'
import { DOME_VIEW_HALF, DOME_VIEW_SIZE } from './constants'
import { clampDomeZoom, DOME_ZOOM_MINOR_LABELS, type DomePan } from './domeZoom'

/** Map SVG viewBox coords (origin at dome center) onto the canvas bitmap. */
export function applyDomeCanvasTransform(
  ctx: CanvasRenderingContext2D,
  rasterPx: number,
  dpr: number,
): number {
  const scale = (dpr * rasterPx) / DOME_VIEW_SIZE
  ctx.setTransform(scale, 0, 0, scale, scale * DOME_VIEW_HALF, scale * DOME_VIEW_HALF)
  return scale
}

type ProjectFn = (az: number, el: number) => { x: number; y: number; visible: boolean }

export const MINOR_SAT_DOT_RADIUS = 1.1
export const MINOR_SAT_CANVAS_HIT_PX = 14

export function shouldDrawMinorSatelliteLabels(zoom: number): boolean {
  return clampDomeZoom(zoom) >= DOME_ZOOM_MINOR_LABELS - 1e-3
}

/** ViewBox font size for canvas labels (ramps up from 150% zoom). */
export function minorSatelliteLabelFontSize(zoom: number): number {
  const z = clampDomeZoom(zoom)
  if (z < DOME_ZOOM_MINOR_LABELS - 1e-3) return 0
  return Math.min(9, 4.8 + (z - DOME_ZOOM_MINOR_LABELS) * 2.6)
}

/** Compact dome label for bulk TLE satellites (Starlink, etc.). */
export function satelliteShortLabel(name: string): string {
  const starlink = /^STARLINK[-\s]?/i.exec(name)
  if (starlink) {
    const rest = name.slice(starlink[0].length).trim()
    return rest ? `SL ${rest}` : 'SL'
  }
  if (name.length > 16) return `${name.slice(0, 14)}…`
  return name
}

/** Map a screen point into dome viewBox coords (matches pan/zoom on the surface). */
export function clientToDomeViewBox(
  clientX: number,
  clientY: number,
  surfaceRect: DOMRect,
  pan: DomePan,
  zoom: number,
): { x: number; y: number } {
  const cx = surfaceRect.left + surfaceRect.width / 2
  const cy = surfaceRect.top + surfaceRect.height / 2
  const halfPx = Math.min(surfaceRect.width, surfaceRect.height) / 2
  const localX = (clientX - cx - pan.x) / zoom
  const localY = (clientY - cy - pan.y) / zoom
  const vbScale = halfPx > 0 ? DOME_VIEW_HALF / halfPx : 1
  return { x: localX * vbScale, y: localY * vbScale }
}

export function viewBoxHitRadiusFromClientPx(
  radiusPx: number,
  surfaceRect: DOMRect,
  zoom: number,
): number {
  const halfPx = Math.min(surfaceRect.width, surfaceRect.height) / 2
  if (halfPx <= 0 || zoom <= 0) return radiusPx
  const localPx = radiusPx / zoom
  return localPx * (DOME_VIEW_HALF / halfPx)
}

export function pickNearestSatellite(
  satellites: SkyTarget[],
  project: ProjectFn,
  viewX: number,
  viewY: number,
  hitRadiusViewBox: number,
): string | null {
  let best: { id: string; d: number } | null = null
  for (const s of satellites) {
    const pos = project(s.azimuthDeg, s.elevationDeg)
    if (!pos.visible) continue
    const d = Math.hypot(pos.x - viewX, pos.y - viewY)
    if (d > hitRadiusViewBox) continue
    if (!best || d < best.d) best = { id: s.id, d }
  }
  return best?.id ?? null
}