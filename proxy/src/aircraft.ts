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

/** OpenSky asks for an identifiable UA (https://opensky-network.org/about/faq). */
const OPEN_SKY_HEADERS: HeadersInit = {
  Accept: 'application/json',
  'User-Agent':
    'overhead-sky-dome/1.0 (+https://github.com/vargamateistvan/overhead; aircraft-proxy)',
}

const UPSTREAM_TIMEOUT_MS = 12_000
const OPEN_SKY_TIMEOUT_MS = 25_000
/** adsb.fi often stalls from Cloudflare egress — do not block OpenSky on it. */
const FI_UPSTREAM_TIMEOUT_MS = 4_000

async function fetchUpstreamText(
  url: string,
  headers: HeadersInit,
  timeoutMs = UPSTREAM_TIMEOUT_MS,
  init?: RequestInit,
): Promise<{ res: Response; body: string }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    })
    const body = await res.text()
    return { res, body }
  } finally {
    clearTimeout(timer)
  }
}

async function tryOpenSkyAsAdsb(
  lat: number,
  lon: number,
  dist: number,
): Promise<{ response: Response | null; status: number }> {
  const url = openSkyStatesUrl(lat, lon, dist)
  const attempts: RequestInit[] = [
    { cf: { cacheTtl: 30, cacheEverything: true } },
    {},
  ]
  let lastStatus = 0
  for (const extra of attempts) {
    try {
      const { res, body } = await fetchUpstreamText(
        url,
        OPEN_SKY_HEADERS,
        OPEN_SKY_TIMEOUT_MS,
        extra,
      )
      lastStatus = res.status
      const adsb = openSkyStatesToAdsbJson(body)
      if (res.ok && adsb != null) {
        return { response: jsonUpstreamResponse(200, adsb, res.headers), status: res.status }
      }
    } catch {
      lastStatus = 0
    }
  }
  return { response: null, status: lastStatus }
}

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

  if (!apiKey) {
    const openSkyOnly = await tryOpenSkyAsAdsb(lat, lon, dist)
    if (openSkyOnly.response) return openSkyOnly.response
  }

  const openSkyPromise = tryOpenSkyAsAdsb(lat, lon, dist)

  let { res: lolRes, body: lolBody } = await fetchUpstreamText(
    lolAircraftUrl(lat, lon, dist),
    lolHeaders,
  )
  if (lolRes.status === 401 && apiKey) {
    ;({ res: lolRes, body: lolBody } = await fetchUpstreamText(
      lolAircraftUrl(lat, lon, dist),
      UPSTREAM_HEADERS,
    ))
  }
  if (lolRes.ok && isAdsbAircraftJson(lolBody)) {
    void openSkyPromise
    return jsonUpstreamResponse(lolRes.status, lolBody, lolRes.headers)
  }
  if (lolRes.status === 429) {
    const openSky = await openSkyPromise
    if (openSky.response) return openSky.response
    return jsonUpstreamResponse(429, lolBody || '{"msg":"rate limited"}', lolRes.headers)
  }

  const openSky = await openSkyPromise
  if (openSky.response) return openSky.response

  const skipFi = lolRes.status === 403 || lolRes.status === 401
  let fiStatus: number | undefined
  if (!skipFi) {
    try {
      const { res: fiRes, body: fiBody } = await fetchUpstreamText(
        fiAircraftUrl(lat, lon, dist),
        UPSTREAM_HEADERS,
        FI_UPSTREAM_TIMEOUT_MS,
      )
      fiStatus = fiRes.status
      if (fiRes.ok && isAdsbAircraftJson(fiBody)) {
        return jsonUpstreamResponse(fiRes.status, fiBody, fiRes.headers)
      }
    } catch {
      fiStatus = 0
    }
  }

  const detail =
    lolRes.status === 429
      ? 'adsb.lol rate limited — set ADSB_LOL_API_KEY on the worker'
      : lolRes.status === 401
        ? 'adsb.lol API key invalid — run `yarn mint-adsb-lol-key` and `wrangler secret put ADSB_LOL_API_KEY`'
        : lolRes.status === 403
          ? 'adsb.lol blocked without ADSB_LOL_API_KEY — run GitHub workflow “Refresh adsb.lol API key” or mint locally'
          : 'adsb.lol, adsb.fi, and OpenSky unavailable from this proxy'

  return jsonUpstreamResponse(
    502,
    JSON.stringify({
      error: 'upstream_unavailable',
      detail,
      lol_status: lolRes.status,
      fi_status: fiStatus,
      opensky_status: openSky.status,
    }),
    lolRes.headers,
  )
}

function jsonUpstreamResponse(status: number, body: string, upstream: Headers): Response {
  const headers = new Headers(upstream)
  headers.set('Content-Type', 'application/json')
  return new Response(body, { status, headers })
}