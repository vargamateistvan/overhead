import { compareSatellitesForDomeDraw, ISS_SAT_ID } from '../data/satellites'
import type { SkyTarget } from '../types'

/** Hide other sats this close to ISS on the dome (docked Progress, POISK, etc.). */
export const ISS_DOME_OVERLAP_HIDE_RADIUS = 22

type Projected = { x: number; y: number; visible: boolean }

export function prepareSatellitesForDomeDraw(
  satellites: SkyTarget[],
  project: (az: number, el: number) => Projected,
  keepVisibleId: string | null = null,
): SkyTarget[] {
  const sorted = [...satellites].sort(compareSatellitesForDomeDraw)
  const iss = sorted.find((s) => s.id === ISS_SAT_ID)
  if (!iss) return sorted

  const issPos = project(iss.azimuthDeg, iss.elevationDeg)
  if (!issPos.visible) return sorted

  return sorted.filter((s) => {
    if (s.id === ISS_SAT_ID || s.id === keepVisibleId) return true
    const pos = project(s.azimuthDeg, s.elevationDeg)
    if (!pos.visible) return false
    return Math.hypot(pos.x - issPos.x, pos.y - issPos.y) >= ISS_DOME_OVERLAP_HIDE_RADIUS
  })
}