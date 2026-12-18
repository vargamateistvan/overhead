import { compareSatellitesForDomeDraw, isPrimarySatellite, ISS_SAT_ID } from '../data/satellites'
import type { SkyTarget } from '../types'

/** Hide bulk TLE dots this close to ISS in dome SVG units. */
export const ISS_DOME_OVERLAP_HIDE_RADIUS = 16

type Projected = { x: number; y: number; visible: boolean }

export function prepareSatellitesForDomeDraw(
  satellites: SkyTarget[],
  project: (az: number, el: number) => Projected,
): SkyTarget[] {
  const sorted = [...satellites].sort(compareSatellitesForDomeDraw)
  const iss = sorted.find((s) => s.id === ISS_SAT_ID)
  if (!iss) return sorted

  const issPos = project(iss.azimuthDeg, iss.elevationDeg)
  if (!issPos.visible) return sorted

  return sorted.filter((s) => {
    if (isPrimarySatellite(s)) return true
    const pos = project(s.azimuthDeg, s.elevationDeg)
    if (!pos.visible) return false
    return Math.hypot(pos.x - issPos.x, pos.y - issPos.y) >= ISS_DOME_OVERLAP_HIDE_RADIUS
  })
}