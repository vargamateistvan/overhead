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

/**
 * Val Town relays fetch ADS-B off Cloudflare, so they are not hit by the
 * Worker 403. cors.dev shares adsb.lol's unkeyed daily quota and 429s.
 */
export function valTownRelayUrl(lat: number, lon: number, dist: number): string {
  return `https://adsb-relay.val.run/?lat=${lat}&lon=${lon}&radius=${dist}`
}

export function capsuleRelayUrl(lat: number, lon: number, dist: number): string {
  return `https://hello-http.val.run/v2/point/${lat}/${lon}/${dist}`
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
  Accept: 'application/json,text/plain,*/*',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://globe.adsb.lol/',
} as const

const RELAY_HEADERS: HeadersInit = {
  Accept: 'application/json',
}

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
    {},
    { cf: { cacheTtl: 30, cacheEverything: true } },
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

async function tryJsonRelay(
  url: string,
): Promise<{ response: Response | null; status: number }> {
  try {
    const { res, body } = await fetchUpstreamText(url, RELAY_HEADERS)
    if (res.ok && isAdsbAircraftJson(body)) {
      return { response: jsonUpstreamResponse(200, body, res.headers), status: res.status }
    }
    return { response: null, status: res.status }
  } catch {
    return { response: null, status: 0 }
  }
}

async function tryValTownRelays(
  lat: number,
  lon: number,
  dist: number,
): Promise<{ response: Response | null; status: number }> {
  const [primary, fallback] = await Promise.all([
    tryJsonRelay(valTownRelayUrl(lat, lon, dist)),
    tryJsonRelay(capsuleRelayUrl(lat, lon, dist)),
  ])
  if (primary.response) return primary
  if (fallback.response) return fallback
  return { response: null, status: primary.status || fallback.status }
}

async function tryFiAsAdsb(
  lat: number,
  lon: number,
  dist: number,
): Promise<{ response: Response | null; status: number }> {
  try {
    const { res, body } = await fetchUpstreamText(
      fiAircraftUrl(lat, lon, dist),
      UPSTREAM_HEADERS,
      FI_UPSTREAM_TIMEOUT_MS,
    )
    if (res.ok && isAdsbAircraftJson(body)) {
      return { response: jsonUpstreamResponse(res.status, body, res.headers), status: res.status }
    }
    return { response: null, status: res.status }
  } catch {
    return { response: null, status: 0 }
  }
}

async function fetchLolAircraft(
  lat: number,
  lon: number,
  dist: number,
  apiKey: string | undefined,
): Promise<{ res: Response; body: string; keyed: boolean; firstStatus: number }> {
  const keyed = Boolean(apiKey)
  const lolHeaders: HeadersInit = { ...UPSTREAM_HEADERS }
  if (apiKey) {
    ;(lolHeaders as Record<string, string>)['x-api-key'] = apiKey
  }

  try {
    let { res, body } = await fetchUpstreamText(lolAircraftUrl(lat, lon, dist), lolHeaders)
    const firstStatus = res.status
    if (res.status === 401 && apiKey) {
      ;({ res, body } = await fetchUpstreamText(lolAircraftUrl(lat, lon, dist), UPSTREAM_HEADERS))
    }
    return { res, body, keyed, firstStatus }
  } catch {
    return { res: new Response('', { status: 504 }), body: '', keyed, firstStatus: 0 }
  }
}

export async function fetchAircraftUpstream(
  lat: number,
  lon: number,
  dist: number,
  apiKey: string | undefined,
): Promise<Response> {
  const key = apiKey?.trim() || undefined
  const fiPromise = tryFiAsAdsb(lat, lon, dist)
  const relayPromise = tryValTownRelays(lat, lon, dist)
  const openSkyPromise = tryOpenSkyAsAdsb(lat, lon, dist)

  const { res: lolRes, body: lolBody, keyed, firstStatus } = await fetchLolAircraft(
    lat,
    lon,
    dist,
    key,
  )
  if (lolRes.ok && isAdsbAircraftJson(lolBody)) {
    void fiPromise
    void relayPromise
    void openSkyPromise
    return jsonUpstreamResponse(lolRes.status, lolBody, lolRes.headers)
  }

  const fi = await fiPromise
  if (fi.response) {
    void relayPromise
    void openSkyPromise
    return fi.response
  }

  const relay = await relayPromise
  if (relay.response) {
    void openSkyPromise
    return relay.response
  }

  const openSky = await openSkyPromise
  if (openSky.response) return openSky.response

  if (lolRes.status === 429) {
    return jsonUpstreamResponse(429, lolBody || '{"msg":"rate limited"}', lolRes.headers)
  }

  const detail =
    lolRes.status === 429
      ? 'adsb.lol rate limited — set ADSB_LOL_API_KEY on the worker'
      : lolRes.status === 401
        ? 'adsb.lol API key invalid — run `yarn mint-adsb-lol-key` and `wrangler secret put ADSB_LOL_API_KEY`'
        : lolRes.status === 403 && !keyed
          ? 'adsb.lol blocked without ADSB_LOL_API_KEY — run GitHub workflow “Refresh adsb.lol API key” or mint locally'
          : lolRes.status === 403
            ? 'adsb.lol blocked this proxy even with ADSB_LOL_API_KEY — refresh the key, then retry adsb.fi / OpenSky fallbacks'
            : 'adsb.lol, adsb.fi, Val Town relays, and OpenSky unavailable from this proxy'

  console.log(
    JSON.stringify({
      aircraft_upstream: {
        lol_status: lolRes.status,
        lol_first_status: firstStatus,
        lol_keyed: keyed,
        fi_status: fi.status,
        relay_status: relay.status,
        opensky_status: openSky.status,
      },
    }),
  )

  return jsonUpstreamResponse(
    502,
    JSON.stringify({
      error: 'upstream_unavailable',
      detail,
      lol_status: lolRes.status,
      lol_first_status: firstStatus,
      lol_keyed: keyed,
      fi_status: fi.status,
      relay_status: relay.status,
      opensky_status: openSky.status,
    }),
    lolRes.headers,
  )
}

function jsonUpstreamResponse(status: number, body: string, _upstream: Headers): Response {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}