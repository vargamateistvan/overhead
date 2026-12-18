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

function parseNoaaKpRow(row: unknown): SpaceWeatherPayload | null {
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    const r = row as { time_tag?: string; Kp?: number; kp?: number }
    const observedAt = r.time_tag ?? ''
    const kp = Number(r.Kp ?? r.kp)
    if (!observedAt || !Number.isFinite(kp)) return null
    return { kp, observedAt }
  }
  if (Array.isArray(row) && row.length >= 2) {
    const observedAt = String(row[0] ?? '')
    if (observedAt === 'time_tag') return null
    const kp = Number(row[1])
    if (!observedAt || !Number.isFinite(kp)) return null
    return { kp, observedAt }
  }
  return null
}

/** NOAA serves either an array of objects or legacy header + row arrays. */
export function parseNoaaKpIndex(data: unknown): SpaceWeatherPayload | null {
  if (!Array.isArray(data) || data.length === 0) return null
  for (let i = data.length - 1; i >= 0; i--) {
    const parsed = parseNoaaKpRow(data[i])
    if (parsed) return parsed
  }
  return null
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