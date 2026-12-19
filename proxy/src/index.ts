import { corsHeaders, parseAllowedOrigins } from './cors'
import { handleAircraft } from './routes/aircraftRoute'
import { handleConditions } from './routes/conditions'
import { handleSpaceWeather } from './routes/spaceWeather'
import { handleStarInfo } from './routes/starInfo'
import { handleSkyBrightness } from './routes/skyBrightness'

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

    if (request.method !== 'GET') {
      return new Response('Not found', { status: 404, headers: cors })
    }

    switch (url.pathname) {
      case '/aircraft':
        return handleAircraft(url, cors, env.ADSB_LOL_API_KEY)
      case '/conditions':
        return handleConditions(url, cors)
      case '/space-weather':
        return handleSpaceWeather(cors)
      case '/star-info':
        return handleStarInfo(url, cors)
      case '/sky-brightness':
        return handleSkyBrightness(url, cors)
      default:
        return new Response('Not found', { status: 404, headers: cors })
    }
  },
}