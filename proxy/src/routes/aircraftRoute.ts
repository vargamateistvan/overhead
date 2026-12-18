import {
  aircraftCacheKey,
  CACHE_TTL_SECONDS,
  clampNum,
  fetchAircraftUpstream,
} from '../aircraft'
import { matchCached, putCached, withCors } from '../edgeCache'

export async function handleAircraft(
  url: URL,
  cors: HeadersInit,
  apiKey: string | undefined,
): Promise<Response> {
  const lat = clampNum(url.searchParams.get('lat'), -90, 90)
  const lon = clampNum(url.searchParams.get('lon'), -180, 180)
  const dist = clampNum(url.searchParams.get('dist') ?? '150', 1, 250)
  if (lat == null || lon == null || dist == null) {
    return withCors(new Response('Invalid parameters', { status: 400 }), cors)
  }

  const cacheKey = aircraftCacheKey(lat, lon, dist)
  const cached = await matchCached(cacheKey, cors)
  if (cached) return cached

  const upstream = await fetchAircraftUpstream(lat, lon, dist, apiKey)
  const response = withCors(upstream, cors)

  if (upstream.ok) {
    await putCached(cacheKey, response, CACHE_TTL_SECONDS)
  }

  return response
}