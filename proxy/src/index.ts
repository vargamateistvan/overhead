import {
  aircraftCacheKey,
  CACHE_TTL_SECONDS,
  clampNum,
  fetchAircraftUpstream,
} from './aircraft'
import { corsHeaders, parseAllowedOrigins } from './cors'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')
    const allowed = parseAllowedOrigins(env.ALLOWED_ORIGIN)
    const allowWildcard = allowed.length === 0
    const cors = corsHeaders(origin, allowed, allowWildcard)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    if (request.method !== 'GET' || url.pathname !== '/aircraft') {
      return new Response('Not found', { status: 404, headers: cors })
    }

    const lat = clampNum(url.searchParams.get('lat'), -90, 90)
    const lon = clampNum(url.searchParams.get('lon'), -180, 180)
    const dist = clampNum(url.searchParams.get('dist') ?? '150', 1, 250)
    if (lat == null || lon == null || dist == null) {
      return new Response('Invalid parameters', { status: 400, headers: cors })
    }

    const cacheKey = aircraftCacheKey(lat, lon, dist)
    const cached = await caches.default.match(cacheKey)
    if (cached) {
      const headers = new Headers(cached.headers)
      for (const [k, v] of Object.entries(cors)) headers.set(k, v)
      return new Response(cached.body, { status: cached.status, headers })
    }

    const upstream = await fetchAircraftUpstream(lat, lon, dist, env.ADSB_LOL_API_KEY)
    const body = await upstream.text()
    const headers = new Headers(upstream.headers)
    headers.set('Content-Type', 'application/json')
    for (const [k, v] of Object.entries(cors)) headers.set(k, v)

    const response = new Response(body, { status: upstream.status, headers })

    if (upstream.ok) {
      const toCache = response.clone()
      toCache.headers.set('Cache-Control', `max-age=${CACHE_TTL_SECONDS}`)
      await caches.default.put(cacheKey, toCache)
    }

    return response
  },
}