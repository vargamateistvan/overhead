import { clampNum } from '../aircraft'
import { jsonResponse, matchCached, putCached, withCors } from '../edgeCache'
import { UPSTREAM_HEADERS } from '../upstream'

export const STAR_INFO_CACHE_TTL_SECONDS = 86_400

export type StarInfoPayload = {
  mainId?: string
  objectType?: string
  spectralType?: string
  magnitude?: number
  parallaxMas?: number
  distanceLy?: number
  fetchedAt: string
}

export function starInfoCacheKey(hip: number): string {
  return `https://cache.overhead/star-info?hip=${hip}`
}

export function simbadUrl(hip: number): string {
  const url = new URL('https://simbad.cds.unistra.fr/simbad/sim-id')
  url.searchParams.set('Ident', `HIP ${hip}`)
  url.searchParams.set('output.format', 'JSON')
  return url.toString()
}

function simbadField(root: unknown, key: string): string | undefined {
  if (!root || typeof root !== 'object') return undefined
  const node = (root as Record<string, unknown>)[key]
  if (node == null) return undefined
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (typeof node === 'object' && node !== null && 'value' in node) {
    const v = (node as { value?: unknown }).value
    if (v == null) return undefined
    return String(v)
  }
  return undefined
}

function simbadNumber(root: unknown, key: string): number | undefined {
  const s = simbadField(root, key)
  if (s == null) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}

export function parseSimbadStarInfo(data: unknown, fetchedAt: string): StarInfoPayload | null {
  if (!data || typeof data !== 'object') return null
  const root = data as Record<string, unknown>
  const magnitude = simbadNumber(root, 'FLUX_V') ?? simbadNumber(root, 'Vmag')
  const parallaxMas = simbadNumber(root, 'PLX_VALUE') ?? simbadNumber(root, 'plx')
  let distanceLy: number | undefined
  if (parallaxMas != null && parallaxMas > 0) {
    distanceLy = Math.round((1000 / parallaxMas) * 3.26156 * 10) / 10
  }
  const payload: StarInfoPayload = {
    mainId: simbadField(root, 'main_id') ?? simbadField(root, 'MAIN_ID'),
    objectType: simbadField(root, 'OTYPE') ?? simbadField(root, 'otype'),
    spectralType: simbadField(root, 'SP_TYPE') ?? simbadField(root, 'sp_type'),
    magnitude,
    parallaxMas,
    distanceLy,
    fetchedAt,
  }
  if (
    !payload.mainId &&
    !payload.objectType &&
    !payload.spectralType &&
    payload.magnitude == null &&
    payload.parallaxMas == null
  ) {
    return null
  }
  return payload
}

export async function handleStarInfo(url: URL, cors: HeadersInit): Promise<Response> {
  const hip = clampNum(url.searchParams.get('hip'), 1, 999_999)
  if (hip == null) {
    return withCors(jsonResponse({ error: 'invalid_parameters' }, 400), cors)
  }

  const cacheKey = starInfoCacheKey(hip)
  const cached = await matchCached(cacheKey, cors)
  if (cached) return cached

  const upstream = await fetch(simbadUrl(hip), { headers: UPSTREAM_HEADERS })
  if (!upstream.ok) {
    return withCors(jsonResponse({ error: 'upstream_unavailable' }, 502), cors)
  }

  const data: unknown = await upstream.json()
  const fetchedAt = new Date().toISOString()
  const parsed = parseSimbadStarInfo(data, fetchedAt)
  if (!parsed) {
    return withCors(jsonResponse({ error: 'not_found' }, 404), cors)
  }

  const response = jsonResponse(parsed)
  await putCached(cacheKey, response, STAR_INFO_CACHE_TTL_SECONDS)
  return withCors(response, cors)
}