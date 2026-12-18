export const CACHE_TTL_SECONDS = 15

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

export async function fetchAircraftUpstream(
  lat: number,
  lon: number,
  dist: number,
  apiKey: string | undefined,
): Promise<Response> {
  const lolHeaders: HeadersInit = {
    Accept: 'application/json',
    'User-Agent': 'overhead-sky-dome/1.0',
  }
  if (apiKey) {
    ;(lolHeaders as Record<string, string>)['x-api-key'] = apiKey
  }

  let upstream = await fetch(lolAircraftUrl(lat, lon, dist), { headers: lolHeaders })
  if (!upstream.ok) {
    upstream = await fetch(fiAircraftUrl(lat, lon, dist), {
      headers: { Accept: 'application/json', 'User-Agent': 'overhead-sky-dome/1.0' },
    })
  }
  return upstream
}