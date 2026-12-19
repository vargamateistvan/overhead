/** SVG horizon radius matching design dome (viewBox units). */
export const HORIZON_R = 410

/** Muted radar / HUD accent (matches `--color-dark-primary`). */
export const DOME_ACCENT = '#5DA9C4'
export const DOME_ACCENT_SOFT = '#8EC5DB'
/** Soft blue-gray grid strokes. */
export const DOME_GRID = '#2A3344'
export const DOME_GRID_STRONG = '#384357'

/** Concentric dashed altitude rings (viewBox units), matching SkyDome. */
export const ALTITUDE_RING_RADII = [342, 274, 205, 137, 68] as const

export const DOME_VIEW_SIZE = 940
export const DOME_VIEW_HALF = DOME_VIEW_SIZE / 2

/** Telemetry labels on the polar dome (SVG `fontFamily`). */
export const DOME_MONO_FONT = 'JetBrains Mono'

export function elevationDegForRingRadius(r: number): number {
  return Math.round(90 * (1 - r / HORIZON_R))
}