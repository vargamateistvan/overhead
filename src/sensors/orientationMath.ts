export type Boresight = { azimuthDeg: number; elevationDeg: number }

export function screenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0
  const angle = window.screen?.orientation?.angle
  if (typeof angle === 'number' && Number.isFinite(angle)) return angle
  const legacy = (window as Window & { orientation?: number }).orientation
  return typeof legacy === 'number' && Number.isFinite(legacy) ? legacy : 0
}

export function shortestHeadingDeltaDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180
}

export function smoothHeadingDeg(current: number, target: number, factor: number): number {
  const delta = shortestHeadingDeltaDeg(current, target)
  return (current + delta * factor + 360) % 360
}

/** Compass heading (0 = north, clockwise), or null when unknown. */
export function compassHeadingFromEvent(
  e: DeviceOrientationEvent,
  opts?: { trustRelativeAlpha?: boolean },
): number | null {
  const ios = e as DeviceOrientationEvent & { webkitCompassHeading?: number }
  if (typeof ios.webkitCompassHeading === 'number' && !Number.isNaN(ios.webkitCompassHeading)) {
    return ios.webkitCompassHeading
  }
  if (e.alpha == null || Number.isNaN(e.alpha)) return null

  const absolute = (e as DeviceOrientationEvent & { absolute?: boolean }).absolute === true
  if (!absolute && !opts?.trustRelativeAlpha) return null

  const orient = screenOrientationAngle()
  return (360 - e.alpha + orient) % 360
}

/** Pointing direction from device tilt (portrait-first), in horizon az/el degrees. */
export function boresightFromDeviceTilt(
  headingDeg: number,
  beta: number,
  gamma: number,
): Boresight | null {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma) || !Number.isFinite(headingDeg)) return null

  const betaRad = (beta * Math.PI) / 180
  const gammaRad = (gamma * Math.PI) / 180
  const sinEl = Math.cos(betaRad) * Math.cos(gammaRad)
  const elevationDeg = Math.max(
    0,
    Math.min(90, (Math.asin(Math.min(1, Math.max(-1, sinEl))) * 180) / Math.PI),
  )

  return { azimuthDeg: headingDeg, elevationDeg }
}