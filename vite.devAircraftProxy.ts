import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Plugin, ViteDevServer } from 'vite'

async function serveDevAircraft(
  req: import('http').IncomingMessage,
  res: import('http').ServerResponse,
): Promise<boolean> {
  const rawUrl = req.url ?? ''
  const pathname = rawUrl.split('?')[0] ?? ''
  if (pathname !== '/aircraft') return false

  const aircraftUrl = pathToFileURL(
    path.join(process.cwd(), 'proxy', 'src', 'aircraft.ts'),
  ).href
  const { clampNum, fetchAircraftUpstream } = await import(aircraftUrl)

  const url = new URL(rawUrl, 'http://localhost')
  const lat = clampNum(url.searchParams.get('lat'), -90, 90)
  const lon = clampNum(url.searchParams.get('lon'), -180, 180)
  const dist = clampNum(url.searchParams.get('dist') ?? '150', 1, 250)
  if (lat == null || lon == null || dist == null) {
    res.statusCode = 400
    res.end('Invalid parameters')
    return true
  }

  const apiKey = process.env.ADSB_LOL_API_KEY
  const upstream = await fetchAircraftUpstream(lat, lon, dist, apiKey)
  const body = await upstream.text()
  res.statusCode = upstream.status
  res.setHeader('Content-Type', upstream.headers.get('Content-Type') ?? 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.end(body)
  return true
}

export function devAircraftProxyPlugin(): Plugin {
  return {
    name: 'overhead-dev-aircraft-proxy',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        void serveDevAircraft(req, res)
          .then((handled) => {
            if (!handled) next()
          })
          .catch(next)
      })
    },
  }
}