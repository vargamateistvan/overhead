export function isLocalOrigin(origin: string): boolean {
  try {
    const url = new URL(origin)
    return (
      url.origin === origin &&
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    )
  } catch {
    return false
  }
}

export function parseAllowedOrigins(allowed: string | undefined): string[] {
  if (!allowed?.trim()) return []
  return allowed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function isAllowedOrigin(origin: string, allowedList: string[], allowWildcard: boolean): boolean {
  if (allowWildcard && allowedList.length === 0) return true
  if (isLocalOrigin(origin)) return true
  return allowedList.includes(origin)
}

export function corsHeaders(
  origin: string | null,
  allowedList: string[],
  allowWildcard: boolean,
): HeadersInit {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
  if (!origin) {
    if (allowWildcard && allowedList.length === 0) headers['Access-Control-Allow-Origin'] = '*'
    return headers
  }
  if (isAllowedOrigin(origin, allowedList, allowWildcard)) {
    headers['Access-Control-Allow-Origin'] = origin
  }
  return headers
}