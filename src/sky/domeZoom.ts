export const DOME_ZOOM_MIN = 0.85
export const DOME_ZOOM_MAX = 2.75
export const DOME_ZOOM_DEFAULT = 1

/** Full overhead dome spans 940 SVG units (see SkyDome viewBox). */
export const DOME_VIEWBOX_SPAN = 940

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

export type DomePan = { x: number; y: number }

export const DOME_PAN_DEFAULT: DomePan = { x: 0, y: 0 }

/** Keep `focal` (px from viewport center) fixed while zoom changes. */
export function panForZoomAtFocal(
  pan: DomePan,
  oldZoom: number,
  newZoom: number,
  focalX: number,
  focalY: number,
): DomePan {
  if (oldZoom === newZoom) return pan
  const ratio = newZoom / oldZoom
  return {
    x: focalX - (focalX - pan.x) * ratio,
    y: focalY - (focalY - pan.y) * ratio,
  }
}

export function isDomeZoomedForPan(zoom: number): boolean {
  return zoom > DOME_ZOOM_DEFAULT + 1e-3
}

export function domeSvgViewBox(zoom: number, pan: DomePan, domeSizePx: number): string {
  const span = DOME_VIEWBOX_SPAN / zoom
  if (domeSizePx <= 0 || span <= 0) {
    const half = DOME_VIEWBOX_SPAN / 2
    return `${-half} ${-half} ${DOME_VIEWBOX_SPAN} ${DOME_VIEWBOX_SPAN}`
  }
  const unitsPerPx = span / domeSizePx
  const minX = -span / 2 - pan.x * unitsPerPx
  const minY = -span / 2 - pan.y * unitsPerPx
  const round = (n: number) => Math.round(n * 100) / 100
  return `${round(minX)} ${round(minY)} ${round(span)} ${round(span)}`
}

export function clampDomePan(pan: DomePan, zoom: number, domeSizePx: number): DomePan {
  if (!isDomeZoomedForPan(zoom)) return DOME_PAN_DEFAULT
  const max = Math.max(0, domeSizePx * (zoom - 1) * 0.55)
  return {
    x: Math.min(max, Math.max(-max, pan.x)),
    y: Math.min(max, Math.max(-max, pan.y)),
  }
}