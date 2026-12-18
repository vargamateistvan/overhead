import type { SatelliteTierFilter, SkyTarget } from '../types'

const ISS_SAT_ID = 'sat-25544'

export function isPrimarySatellite(target: SkyTarget): boolean {
  return target.id === ISS_SAT_ID || target.satelliteLabeled === true
}

export function filterSatellitesByTier(
  targets: SkyTarget[],
  tier: SatelliteTierFilter,
): SkyTarget[] {
  if (tier === 'all') return targets
  if (tier === 'primary') return targets.filter(isPrimarySatellite)
  return targets.filter((t) => !isPrimarySatellite(t))
}