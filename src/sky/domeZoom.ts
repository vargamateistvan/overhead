export const DOME_ZOOM_MIN = 0.85
export const DOME_ZOOM_MAX = 2.75
export const DOME_ZOOM_DEFAULT = 1
/** Canvas minor-sat labels appear at this zoom and above (150%). */
export const DOME_ZOOM_MINOR_LABELS = 1.5
/** Default star labels: brighter than this magnitude at 100% zoom. */
export const DOME_STAR_MAG_AT_REST = 1.5
/** Star catalog magnitude cap when fully zoomed in. */
export const DOME_STAR_MAG_ZOOM_MAX = 3.1
export const DOME_ZOOM_SLIDER_STEP_PCT = 5
export const DOME_ZOOM_BUTTON_STEP = 0.15

export function clampDomeZoom(value: number): number {
  if (!Number.isFinite(value)) return DOME_ZOOM_DEFAULT
  return Math.min(DOME_ZOOM_MAX, Math.max(DOME_ZOOM_MIN, value))
}

export function domeZoomToPercent(zoom: number): number {
  return Math.round(clampDomeZoom(zoom) * 100)
}

export function domeZoomFromPercent(percent: number): number {
  return clampDomeZoom(percent / 100)
}

export function isDefaultDomeZoom(zoom: number): boolean {
  return Math.abs(clampDomeZoom(zoom) - DOME_ZOOM_DEFAULT) < 0.005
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

/** Bitmap multiplier for the dome SVG before CSS zoom (keeps labels sharp). */
export function shouldShowCelestialNames(zoom: number): boolean {
  return clampDomeZoom(zoom) >= DOME_ZOOM_MINOR_LABELS - 1e-3
}

/** ViewBox font size for star / constellation labels when zoomed. */
export function celestialNameFontSize(zoom: number): number {
  const z = clampDomeZoom(zoom)
  if (!shouldShowCelestialNames(zoom)) return 11
  return Math.min(12, 8.5 + (z - DOME_ZOOM_MINOR_LABELS) * 2.2)
}

/** How faint a star may be while still showing its name at the current zoom. */
export function starMagnitudeLabelCutoff(zoom: number): number {
  if (!shouldShowCelestialNames(zoom)) return DOME_STAR_MAG_AT_REST
  const z = clampDomeZoom(zoom)
  const span = DOME_ZOOM_MAX - DOME_ZOOM_MINOR_LABELS
  const t = span > 0 ? (z - DOME_ZOOM_MINOR_LABELS) / span : 1
  return DOME_STAR_MAG_AT_REST + t * (DOME_STAR_MAG_ZOOM_MAX - DOME_STAR_MAG_AT_REST)
}

export function shouldShowStarName(
  zoom: number,
  magnitude: number | undefined,
  selected: boolean,
): boolean {
  if (selected) return true
  if (magnitude === undefined || !Number.isFinite(magnitude)) return false
  return magnitude < starMagnitudeLabelCutoff(zoom)
}

export function domeSvgOversampleScale(zoom: number, devicePixelRatio = 1): number {
  const dpr = Number.isFinite(devicePixelRatio) ? Math.min(devicePixelRatio, 2) : 1
  return Math.min(4, Math.max(1, zoom * dpr))
}

export function clampDomePan(
  pan: DomePan,
  zoom: number,
  domeSizePx: number,
  allowRestPan = false,
): DomePan {
  const zoomed = isDomeZoomedForPan(zoom)
  if (!zoomed && !allowRestPan) return DOME_PAN_DEFAULT
  const zoomMax = zoomed ? Math.max(0, domeSizePx * (zoom - 1) * 0.55) : 0
  const restMax = allowRestPan ? Math.max(0, domeSizePx * 0.42) : 0
  const max = Math.max(zoomMax, restMax)
  return {
    x: Math.min(max, Math.max(-max, pan.x)),
    y: Math.min(max, Math.max(-max, pan.y)),
  }
}