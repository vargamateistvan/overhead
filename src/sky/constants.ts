/** SVG horizon radius matching design dome (viewBox units). */
export const HORIZON_R = 410

/** Concentric dashed altitude rings (viewBox units), matching SkyDome. */
export const ALTITUDE_RING_RADII = [342, 274, 205, 137, 68] as const

export const DOME_VIEW_SIZE = 940
export const DOME_VIEW_HALF = DOME_VIEW_SIZE / 2

export function elevationDegForRingRadius(r: number): number {
  return Math.round(90 * (1 - r / HORIZON_R))
}