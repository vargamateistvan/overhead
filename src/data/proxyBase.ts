/** Cloudflare worker base URL (no trailing slash). */
export function proxyBaseUrl(): string | undefined {
  const explicit =
    (import.meta.env.VITE_OVERHEAD_PROXY as string | undefined) ??
    (import.meta.env.VITE_ADSB_PROXY as string | undefined)
  if (!explicit?.trim()) return undefined
  return explicit.replace(/\/$/, '')
}

export function proxyUrl(path: string, params?: Record<string, string>): string | undefined {
  const base = proxyBaseUrl()
  if (!base) return undefined
  const url = new URL(path, `${base}/`)
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  }
  return url.toString()
}