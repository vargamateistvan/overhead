import type { SkyTarget } from '../types'
import { DOME_VIEW_HALF, DOME_VIEW_SIZE } from './constants'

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
export const MINOR_SAT_CANVAS_HIT_PX = 10

export function svgClientToViewBox(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM()
  if (!ctm) return null
  const pt = svg.createSVGPoint()
  pt.x = clientX
  pt.y = clientY
  const loc = pt.matrixTransform(ctm.inverse())
  return { x: loc.x, y: loc.y }
}

export function viewBoxHitRadiusFromScreenPx(svg: SVGSVGElement, radiusPx: number): number {
  const rect = svg.getBoundingClientRect()
  const size = Math.min(rect.width, rect.height)
  if (size <= 0) return radiusPx
  return radiusPx * (DOME_VIEW_SIZE / size)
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