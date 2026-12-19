import { clampNum } from '../aircraft'
import { jsonResponse, matchCached, putCached, withCors } from '../edgeCache'

export const SKY_BRIGHTNESS_CACHE_TTL_SECONDS = 86_400

const GIBS_TEMPLATE =
  'https://gibs-a.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'

export function skyBrightnessCacheKey(lat: number, lon: number): string {
  return `https://cache.overhead/sky-brightness?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`
}

export function latLonToTile(lat: number, lon: number, z: number): { x: number; y: number; fx: number; fy: number } {
  const n = 2 ** z
  const xFloat = ((lon + 180) / 360) * n
  const latRad = (lat * Math.PI) / 180
  const yFloat =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  const x = Math.floor(xFloat)
  const y = Math.floor(yFloat)
  return { x, y, fx: xFloat - x, fy: yFloat - y }
}

/** Map 0–255 nighttime radiance proxy to Bortle class 1–9. */
export function radianceToBortle(gray: number): number {
  if (gray <= 8) return 1
  if (gray <= 18) return 2
  if (gray <= 32) return 3
  if (gray <= 50) return 4
  if (gray <= 72) return 5
  if (gray <= 98) return 6
  if (gray <= 128) return 7
  if (gray <= 168) return 8
  return 9
}

async function samplePngLuminance(url: string, px: number, py: number): Promise<number | null> {
  const res = await fetch(url)
  if (!res.ok) return null
  const buf = new Uint8Array(await res.arrayBuffer())
  if (buf.length < 24) return null
  const sig = [137, 80, 78, 71, 13, 10, 26, 10]
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) return null
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idatParts: Uint8Array[] = []
  let offset = 8
  while (offset + 12 <= buf.length) {
    const len =
      (buf[offset] << 24) | (buf[offset + 1] << 16) | (buf[offset + 2] << 8) | buf[offset + 3]
    const type = String.fromCharCode(buf[offset + 4], buf[offset + 5], buf[offset + 6], buf[offset + 7])
    const data = buf.subarray(offset + 8, offset + 8 + len)
    if (type === 'IHDR' && len >= 13) {
      width =
        (data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3]
      height =
        (data[4] << 24) | (data[5] << 16) | (data[6] << 8) | data[7]
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === 'IDAT') idatParts.push(data)
    else if (type === 'IEND') break
    offset += 12 + len
  }
  if (!width || !height) return null
  const idatLen = idatParts.reduce((s, c) => s + c.length, 0)
  const idat = new Uint8Array(idatLen)
  let wpos = 0
  for (const p of idatParts) {
    idat.set(p, wpos)
    wpos += p.length
  }
  const ds = new DecompressionStream('deflate')
  const writer = ds.writable.getWriter()
  void writer.write(idat)
  void writer.close()
  const inflated = new Uint8Array(
    await new Response(ds.readable).arrayBuffer(),
  )
  const bpp = colorType === 2 ? 3 : colorType === 0 ? 1 : 0
  if (bitDepth !== 8 || !bpp) return null
  const stride = width * bpp
  const cx = Math.min(width - 1, Math.max(0, Math.floor(px * width)))
  const cy = Math.min(height - 1, Math.max(0, Math.floor(py * height)))
  let rowStart = 0
  for (let y = 0; y < height; y++) {
    const filter = inflated[rowStart]
    void filter
    const dataStart = rowStart + 1
  if (y === cy) {
      const idx = dataStart + cx * bpp
      if (colorType === 0) return inflated[idx]
      return Math.round((inflated[idx] + inflated[idx + 1] + inflated[idx + 2]) / 3)
    }
    rowStart += 1 + stride
  }
  return null
}

export async function handleSkyBrightness(url: URL, cors: HeadersInit): Promise<Response> {
  const lat = clampNum(url.searchParams.get('lat'), -90, 90)
  const lon = clampNum(url.searchParams.get('lon'), -180, 180)
  if (lat == null || lon == null) {
    return withCors(jsonResponse({ error: 'invalid_parameters' }, 400), cors)
  }

  const cacheKey = skyBrightnessCacheKey(lat, lon)
  const cached = await matchCached(cacheKey, cors)
  if (cached) return cached

  const z = 6
  const { x, y, fx, fy } = latLonToTile(lat, lon, z)
  const tileUrl = GIBS_TEMPLATE.replace('{z}', String(z)).replace('{y}', String(y)).replace('{x}', String(x))
  let gray = await samplePngLuminance(tileUrl, fx, fy)
  if (gray == null) gray = 40
  const bortle = radianceToBortle(gray)
  const payload = { bortle, radiance: gray, fetchedAt: new Date().toISOString() }
  const response = jsonResponse(payload)
  await putCached(cacheKey, response, SKY_BRIGHTNESS_CACHE_TTL_SECONDS)
  return withCors(response, cors)
}