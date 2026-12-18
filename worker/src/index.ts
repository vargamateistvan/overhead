export interface Env {
  ADSB_LOL_API_KEY?: string
  ALLOWED_ORIGIN?: string
}

const CACHE_TTL_MS = 15_000

function corsHeaders(origin: string | null, allowed: string | undefined): HeadersInit {
  const allow = allowed?.trim() || '*'
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  }
  if (origin && (allow === '*' || origin === allow || allow.split(',').includes(origin))) {
    headers['Access-Control-Allow-Origin'] = origin
  } else if (allow === '*') {
    headers['Access-Control-Allow-Origin'] = '*'
  }
  return headers
}

function clampNum(v: string | null, min: number, max: number): number | null {
  if (v == null) return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) return null
  return n
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin')

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env.ALLOWED_ORIGIN) })
    }

    if (request.method !== 'GET' || url.pathname !== '/aircraft') {
      return new Response('Not found', { status: 404, headers: corsHeaders(origin, env.ALLOWED_ORIGIN) })
    }

    const lat = clampNum(url.searchParams.get('lat'), -90, 90)
    const lon = clampNum(url.searchParams.get('lon'), -180, 180)
    const dist = clampNum(url.searchParams.get('dist') ?? '150', 1, 250)
    if (lat == null || lon == null || dist == null) {
      return new Response('Invalid parameters', {
        status: 400,
        headers: corsHeaders(origin, env.ALLOWED_ORIGIN),
      })
    }

    const latKey = lat.toFixed(2)
    const lonKey = lon.toFixed(2)
    const cacheKey = `https://cache.overhead/aircraft?lat=${latKey}&lon=${lonKey}&dist=${dist}`
    const cache = caches.default
    const cached = await cache.match(cacheKey)
    if (cached) {
      const headers = new Headers(cached.headers)
      for (const [k, v] of Object.entries(corsHeaders(origin, env.ALLOWED_ORIGIN))) {
        headers.set(k, v)
      }
      return new Response(cached.body, { status: cached.status, headers })
    }

    const lolUrl = `https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/${dist}`
    const fiUrl = `https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/${dist}`

    const lolHeaders: HeadersInit = {
      Accept: 'application/json',
      'User-Agent': 'overhead-sky-dome/1.0',
    }
    if (env.ADSB_LOL_API_KEY) {
      ;(lolHeaders as Record<string, string>)['x-api-key'] = env.ADSB_LOL_API_KEY
    }

    let upstream = await fetch(lolUrl, { headers: lolHeaders })
    if (!upstream.ok) {
      upstream = await fetch(fiUrl, {
        headers: { Accept: 'application/json', 'User-Agent': 'overhead-sky-dome/1.0' },
      })
    }

    const body = await upstream.text()
    const headers = new Headers(upstream.headers)
    headers.set('Content-Type', 'application/json')
    for (const [k, v] of Object.entries(corsHeaders(origin, env.ALLOWED_ORIGIN))) {
      headers.set(k, v)
    }

    const response = new Response(body, { status: upstream.status, headers })

    if (upstream.ok) {
      const toCache = response.clone()
      toCache.headers.set('Cache-Control', `max-age=${Math.floor(CACHE_TTL_MS / 1000)}`)
      await cache.put(cacheKey, toCache)
    }

    return response
  },
}