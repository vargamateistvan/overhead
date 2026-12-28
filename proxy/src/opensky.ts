const M_PER_FT = 0.3048
const MPS_TO_KT = 1.943_844_492_440_6
const NM_PER_DEG_LAT = 60

/** Bounding box from observer + nautical-mile radius (OpenSky `states/all`). */
export function openSkyBBox(
  lat: number,
  lon: number,
  distNm: number,
): { lamin: number; lomin: number; lamax: number; lomax: number } {
  const dLat = distNm / NM_PER_DEG_LAT
  const cosLat = Math.cos((lat * Math.PI) / 180)
  const dLon = cosLat > 0.01 ? distNm / (NM_PER_DEG_LAT * cosLat) : dLat
  return {
    lamin: Math.max(-90, lat - dLat),
    lamax: Math.min(90, lat + dLat),
    lomin: Math.max(-180, lon - dLon),
    lomax: Math.min(180, lon + dLon),
  }
}

export function openSkyStatesUrl(lat: number, lon: number, distNm: number): string {
  const { lamin, lomin, lamax, lomax } = openSkyBBox(lat, lon, distNm)
  const url = new URL('https://opensky-network.org/api/states/all')
  url.searchParams.set('lamin', lamin.toFixed(4))
  url.searchParams.set('lomin', lomin.toFixed(4))
  url.searchParams.set('lamax', lamax.toFixed(4))
  url.searchParams.set('lomax', lomax.toFixed(4))
  return url.toString()
}

type OpenSkyState = unknown[]

/**
 * Convert OpenSky state vectors to adsb.lol-shaped JSON for the web client.
 * @see https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
 */
export function openSkyStatesToAdsbJson(body: string): string | null {
  let parsed: { states?: OpenSkyState[] | null }
  try {
    parsed = JSON.parse(body) as { states?: OpenSkyState[] | null }
  } catch {
    return null
  }
  if (!Array.isArray(parsed.states)) return null

  const ac: Record<string, unknown>[] = []
  for (const row of parsed.states) {
    if (!Array.isArray(row) || row.length < 11) continue
    const icao24 = row[0]
    const callsign = row[1]
    const lon = row[5]
    const lat = row[6]
    const baroM = row[7]
    const onGround = row[8]
    const velocityMps = row[9]
    const trueTrack = row[10]
    if (typeof lat !== 'number' || typeof lon !== 'number') continue
    if (onGround === true) continue
    if (baroM == null || typeof baroM !== 'number' || !Number.isFinite(baroM)) continue

    const altFt = baroM / M_PER_FT
    const gs =
      velocityMps != null && typeof velocityMps === 'number' && Number.isFinite(velocityMps)
        ? velocityMps * MPS_TO_KT
        : undefined
    const track =
      trueTrack != null && typeof trueTrack === 'number' && Number.isFinite(trueTrack)
        ? trueTrack
        : undefined

    ac.push({
      hex: String(icao24 ?? ''),
      flight: typeof callsign === 'string' ? callsign.trim() : undefined,
      lat,
      lon,
      alt_baro: altFt,
      gs,
      track,
    })
  }

  return JSON.stringify({ ac, msg: 'opensky', now: Date.now() })
}

export function isOpenSkyStatesJson(body: string): boolean {
  return openSkyStatesToAdsbJson(body) != null
}