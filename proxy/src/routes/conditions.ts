import { clampNum } from '../aircraft'
import { jsonResponse, matchCached, putCached, withCors } from '../edgeCache'
import { UPSTREAM_HEADERS } from '../upstream'

export const CONDITIONS_CACHE_TTL_SECONDS = 1800

export type ConditionsPayload = {
  cloudCoverPct: number
  visibilityM: number | null
  isDay: boolean
  fetchedAt: string
}

export function conditionsCacheKey(lat: number, lon: number): string {
  return `https://cache.overhead/conditions?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`
}

export function openMeteoUrl(lat: number, lon: number): string {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude', String(lat))
  url.searchParams.set('longitude', String(lon))
  url.searchParams.set('current', 'cloud_cover,visibility,is_day')
  url.searchParams.set('timezone', 'auto')
  return url.toString()
}

export function parseOpenMeteoConditions(data: unknown, fetchedAt: string): ConditionsPayload | null {
  if (!data || typeof data !== 'object') return null
  const current = (data as { current?: Record<string, unknown> }).current
  if (!current || typeof current !== 'object') return null
  const cloud = Number(current.cloud_cover)
  const isDayRaw = current.is_day
  const visibility =
    current.visibility == null ? null : Number(current.visibility)
  if (!Number.isFinite(cloud)) return null
  return {
    cloudCoverPct: Math.min(100, Math.max(0, cloud)),
    visibilityM: visibility != null && Number.isFinite(visibility) ? visibility : null,
    isDay: isDayRaw === 1 || isDayRaw === true,
    fetchedAt,
  }
}

export async function handleConditions(
  url: URL,
  cors: HeadersInit,
): Promise<Response> {
  const lat = clampNum(url.searchParams.get('lat'), -90, 90)
  const lon = clampNum(url.searchParams.get('lon'), -180, 180)
  if (lat == null || lon == null) {
    return withCors(jsonResponse({ error: 'invalid_parameters' }, 400), cors)
  }

  const cacheKey = conditionsCacheKey(lat, lon)
  const cached = await matchCached(cacheKey, cors)
  if (cached) return cached

  const upstream = await fetch(openMeteoUrl(lat, lon), { headers: UPSTREAM_HEADERS })
  if (!upstream.ok) {
    return withCors(jsonResponse({ error: 'upstream_unavailable' }, 502), cors)
  }

  const data: unknown = await upstream.json()
  const fetchedAt = new Date().toISOString()
  const parsed = parseOpenMeteoConditions(data, fetchedAt)
  if (!parsed) {
    return withCors(jsonResponse({ error: 'parse_failed' }, 502), cors)
  }

  const response = jsonResponse(parsed)
  await putCached(cacheKey, response, CONDITIONS_CACHE_TTL_SECONDS)
  return withCors(response, cors)
}