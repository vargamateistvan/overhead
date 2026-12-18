export async function matchCached(cacheKey: string, cors: HeadersInit): Promise<Response | null> {
  const cached = await caches.default.match(cacheKey)
  if (!cached) return null
  const headers = new Headers(cached.headers)
  applyCors(headers, cors)
  return new Response(cached.body, { status: cached.status, headers })
}

export async function putCached(
  cacheKey: string,
  response: Response,
  ttlSeconds: number,
): Promise<void> {
  const toCache = response.clone()
  toCache.headers.set('Cache-Control', `max-age=${ttlSeconds}`)
  await caches.default.put(cacheKey, toCache)
}

export function jsonResponse(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders)
  headers.set('Content-Type', 'application/json')
  return new Response(JSON.stringify(body), { status, headers })
}

export function applyCors(headers: Headers, cors: HeadersInit): void {
  const c = new Headers(cors)
  c.forEach((value, key) => headers.set(key, value))
}

export function withCors(response: Response, cors: HeadersInit): Response {
  const headers = new Headers(response.headers)
  applyCors(headers, cors)
  return new Response(response.body, { status: response.status, headers })
}