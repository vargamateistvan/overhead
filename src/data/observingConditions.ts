export type ObservingConditions = {
  cloudCoverPct: number
  visibilityM: number | null
  isDay: boolean
  fetchedAt: string
  relativeHumidityPct?: number | null
  dewpointC?: number | null
  windSpeedMs?: number | null
  cloudLowPct?: number | null
  cloudMidPct?: number | null
  cloudHighPct?: number | null
}

export function formatConditionsLine(conditions: ObservingConditions | null): string | null {
  if (!conditions) return null
  if (conditions.isDay) return 'Daylight — sky map for planning'
  if (conditions.cloudCoverPct >= 70) {
    return `Clouds ~${Math.round(conditions.cloudCoverPct)}% — poor seeing`
  }
  if (conditions.cloudCoverPct <= 30) return 'Clear skies — good for stars'
  return `Clouds ~${Math.round(conditions.cloudCoverPct)}% — mixed seeing`
}