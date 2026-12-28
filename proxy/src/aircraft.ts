import { openSkyStatesToAdsbJson, openSkyStatesUrl } from './opensky'

/** Edge TTL for fresh aircraft JSON (client polls ~12s; longer TTL cuts shared-IP lol usage). */
export const CACHE_TTL_SECONDS = 30
/** Last-good payload kept for rate-limit fallback (see aircraftRoute). */
export const STALE_CACHE_TTL_SECONDS = 600

export function aircraftStaleCacheKey(lat: number, lon: number, dist: number): string {
  return `${aircraftCacheKey(lat, lon, dist)}&stale=1`
}

export function clampNum(v: string | null, min: number, max: number): number | null {
  if (v == null) return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) return null
  return n
}

export function aircraftCacheKey(lat: number, lon: number, dist: number): string {
  return `https://cache.overhead/aircraft?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&dist=${dist}`
}

export function lolAircraftUrl(lat: number, lon: number, dist: number): string {
  return `https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/${dist}`
}

export function fiAircraftUrl(lat: number, lon: number, dist: number): string {
  return `https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/${dist}`
}

/** adsb.lol / adsb.fi v3 responses are JSON objects with an `ac` array. */
export function isAdsbAircraftJson(body: string): boolean {
  const t = body.trim()
  if (!t.startsWith('{')) return false
  try {
    const parsed = JSON.parse(t) as { ac?: unknown }
    return Array.isArray(parsed.ac)
  } catch {
    return false
  }
}

const UPSTREAM_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'overhead-sky-dome/1.0',
} as const

export async function fetchAircraftUpstream(
  lat: number,
  lon: number,
  dist: number,
  apiKey: string | undefined,
): Promise<Response> {
  const lolHeaders: HeadersInit = { ...UPSTREAM_HEADERS }
  if (apiKey) {
    ;(lolHeaders as Record<string, string>)['x-api-key'] = apiKey
  }

  let lolRes = await fetch(lolAircraftUrl(lat, lon, dist), { headers: lolHeaders })
  let lolBody = await lolRes.text()
  if (lolRes.status === 401 && apiKey) {
    lolRes = await fetch(lolAircraftUrl(lat, lon, dist), { headers: UPSTREAM_HEADERS })
    lolBody = await lolRes.text()
  }
  if (lolRes.ok && isAdsbAircraftJson(lolBody)) {
    return jsonUpstreamResponse(lolRes.status, lolBody, lolRes.headers)
  }
  if (lolRes.status === 429) {
    return jsonUpstreamResponse(429, lolBody || '{"msg":"rate limited"}', lolRes.headers)
  }

  const fiRes = await fetch(fiAircraftUrl(lat, lon, dist), { headers: UPSTREAM_HEADERS })
  const fiBody = await fiRes.text()
  if (fiRes.ok && isAdsbAircraftJson(fiBody)) {
    return jsonUpstreamResponse(fiRes.status, fiBody, fiRes.headers)
  }

  const osRes = await fetch(openSkyStatesUrl(lat, lon, dist), { headers: UPSTREAM_HEADERS })
  const osBody = await osRes.text()
  const osAdsb = openSkyStatesToAdsbJson(osBody)
  if (osRes.ok && osAdsb != null) {
    return jsonUpstreamResponse(200, osAdsb, osRes.headers)
  }

  const detail =
    lolRes.status === 429
      ? 'adsb.lol rate limited — set ADSB_LOL_API_KEY on the worker'
      : lolRes.status === 401
        ? 'adsb.lol API key invalid — run `yarn mint-adsb-lol-key` and `wrangler secret put ADSB_LOL_API_KEY`'
        : 'adsb.lol, adsb.fi, and OpenSky unavailable from this proxy'

  return jsonUpstreamResponse(
    502,
    JSON.stringify({
      error: 'upstream_unavailable',
      detail,
      lol_status: lolRes.status,
      opensky_status: osRes.status,
    }),
    lolRes.headers,
  )
}

function jsonUpstreamResponse(status: number, body: string, upstream: Headers): Response {
  const headers = new Headers(upstream)
  headers.set('Content-Type', 'application/json')
  return new Response(body, { status, headers })
}