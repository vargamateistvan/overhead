const DEFAULT_STALE_HOURS = 36

export function catalogAgeHours(fetchedAt: string, nowMs = Date.now()): number | null {
  if (!fetchedAt) return null
  const t = Date.parse(fetchedAt)
  if (!Number.isFinite(t)) return null
  return Math.max(0, (nowMs - t) / 3_600_000)
}

export function isCatalogStale(
  fetchedAt: string,
  thresholdHours = DEFAULT_STALE_HOURS,
  nowMs = Date.now(),
): boolean {
  const age = catalogAgeHours(fetchedAt, nowMs)
  if (age == null) return true
  return age > thresholdHours
}

export function formatCatalogAgeLine(fetchedAt: string, nowMs = Date.now()): string | null {
  if (!fetchedAt) return 'unavailable'
  if (isCatalogStale(fetchedAt, DEFAULT_STALE_HOURS, nowMs)) {
    return 'Satellite catalog outdated — orbits may be off'
  }
  const age = catalogAgeHours(fetchedAt, nowMs)
  if (age == null) return null
  if (age < 1) return 'updated within the last hour'
  const h = Math.round(age)
  return h === 1 ? '1h old' : `${h}h old`
}