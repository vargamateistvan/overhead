import { jsonResponse, matchCached, putCached, withCors } from '../edgeCache'
import { UPSTREAM_HEADERS } from '../upstream'

export const SPACE_WEATHER_CACHE_TTL_SECONDS = 1800
export const NOAA_KP_URL =
  'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'

export type SpaceWeatherPayload = {
  kp: number
  observedAt: string
}

export function spaceWeatherCacheKey(): string {
  return 'https://cache.overhead/space-weather'
}

/** NOAA JSON is a header row plus [time_tag, Kp, ...] rows. */
export function parseNoaaKpIndex(data: unknown): SpaceWeatherPayload | null {
  if (!Array.isArray(data) || data.length < 2) return null
  const last = data[data.length - 1]
  if (!Array.isArray(last) || last.length < 2) return null
  const observedAt = String(last[0] ?? '')
  const kp = Number(last[1])
  if (!observedAt || !Number.isFinite(kp)) return null
  return { kp, observedAt }
}

export async function handleSpaceWeather(cors: HeadersInit): Promise<Response> {
  const cacheKey = spaceWeatherCacheKey()
  const cached = await matchCached(cacheKey, cors)
  if (cached) return cached

  const upstream = await fetch(NOAA_KP_URL, { headers: UPSTREAM_HEADERS })
  if (!upstream.ok) {
    return withCors(jsonResponse({ error: 'upstream_unavailable' }, 502), cors)
  }

  const data: unknown = await upstream.json()
  const parsed = parseNoaaKpIndex(data)
  if (!parsed) {
    return withCors(jsonResponse({ error: 'parse_failed' }, 502), cors)
  }

  const response = jsonResponse(parsed)
  await putCached(cacheKey, response, SPACE_WEATHER_CACHE_TTL_SECONDS)
  return withCors(response, cors)
}