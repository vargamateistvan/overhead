import type { SatelliteTierFilter, SkyTarget } from '../types'

export const ISS_SAT_ID = 'sat-25544'

export function isPrimarySatellite(target: SkyTarget): boolean {
  return target.id === ISS_SAT_ID || target.satelliteLabeled === true
}

/** Lower sorts earlier; ISS is painted last so it stays on top. */
export function compareSatellitesForDomeDraw(a: SkyTarget, b: SkyTarget): number {
  const rank = (t: SkyTarget) =>
    t.id === ISS_SAT_ID ? 2 : isPrimarySatellite(t) ? 1 : 0
  return rank(a) - rank(b)
}

export function filterSatellitesByTier(
  targets: SkyTarget[],
  tier: SatelliteTierFilter,
): SkyTarget[] {
  if (tier === 'all') return targets
  if (tier === 'primary') return targets.filter(isPrimarySatellite)
  return targets.filter((t) => !isPrimarySatellite(t))
}