/** SVG horizon radius matching design dome (viewBox units). */
export const HORIZON_R = 410

/** Muted radar / HUD accent (matches `--color-dark-primary`). */
export const DOME_ACCENT = '#5DA9C4'
export const DOME_ACCENT_SOFT = '#8EC5DB'

/** Dome glyph colors — keep layer filter chips in sync. */
export const LAYER_DISPLAY_COLORS = {
  aircraft: '#FBBF24',
  stars: '#94A3B8',
  constellations: '#64748B',
  planets: '#FDE68A',
  satellites: '#5DA9C4',
  milkyWay: '#A8B4CC',
  meteors: '#A78BFA',
  comets: '#93C5FD',
} as const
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