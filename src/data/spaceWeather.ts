export const AURORA_MIN_LAT = 55
export const AURORA_MIN_KP = 4
/** Civil twilight threshold — match aurora hint to night sky. */
export const AURORA_MAX_SUN_ALT_DEG = -6

export type SpaceWeather = {
  kp: number
  observedAt: string
}

export function formatAuroraLine(
  weather: SpaceWeather | null,
  observerLat: number,
  sunAltDeg: number,
): string | null {
  if (!weather) return null
  if (Math.abs(observerLat) < AURORA_MIN_LAT) return null
  if (sunAltDeg > AURORA_MAX_SUN_ALT_DEG) return null
  if (weather.kp < AURORA_MIN_KP) return null
  return `Kp ${weather.kp.toFixed(0)} — aurora possible tonight`
}