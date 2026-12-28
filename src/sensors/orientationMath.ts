export type Boresight = { azimuthDeg: number; elevationDeg: number; rollDeg: number }

type Vec3 = { x: number; y: number; z: number }
type Mat3 = [number, number, number, number, number, number, number, number, number]

const DEG = Math.PI / 180

export function screenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0
  const angle = window.screen?.orientation?.angle
  if (typeof angle === 'number' && Number.isFinite(angle)) return angle
  const legacy = (window as Window & { orientation?: number }).orientation
  return typeof legacy === 'number' && Number.isFinite(legacy) ? legacy : 0
}

export function normalizeHeadingDeg(deg: number): number {
  return ((deg % 360) + 360) % 360
}

export function shortestHeadingDeltaDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180
}

export function smoothHeadingDeg(current: number, target: number, factor: number): number {
  const delta = shortestHeadingDeltaDeg(current, target)
  return normalizeHeadingDeg(current + delta * factor)
}

export function smoothBoresight(current: Boresight | null, target: Boresight, factor: number): Boresight {
  if (!current) return target
  return {
    azimuthDeg: smoothHeadingDeg(current.azimuthDeg, target.azimuthDeg, factor),
    elevationDeg: current.elevationDeg + (target.elevationDeg - current.elevationDeg) * factor,
    rollDeg: smoothHeadingDeg(current.rollDeg, target.rollDeg, factor),
  }
}

/** Frame-rate independent follow factor. Larger turns catch up faster. */
export function followFactor(deltaDeg: number, dtSec: number): number {
  const dt = Math.min(0.05, Math.max(0.008, dtSec))
  const tau = Math.abs(deltaDeg) > 18 ? 0.045 : 0.12
  return 1 - Math.exp(-dt / tau)
}

function rotZ(deg: number): Mat3 {
  const a = deg * DEG
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [c, -s, 0, s, c, 0, 0, 0, 1]
}

function rotX(deg: number): Mat3 {
  const a = deg * DEG
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [1, 0, 0, 0, c, -s, 0, s, c]
}

function rotY(deg: number): Mat3 {
  const a = deg * DEG
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [c, 0, s, 0, 1, 0, -s, 0, c]
}

function multiply(a: Mat3, b: Mat3): Mat3 {
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0] as Mat3
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] = a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[3 + c]! + a[r * 3 + 2]! * b[6 + c]!
    }
  }
  return out
}

function apply(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
    y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
    z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
  }
}

/** W3C device → earth rotation. Earth: x east, y north, z up. */
export function deviceToEarthMatrix(alpha: number, beta: number, gamma: number): Mat3 {
  // W3C alpha increases clockwise; rotZ uses math CCW-positive.
  return multiply(rotZ(-alpha), multiply(rotX(beta), rotY(gamma)))
}

/** Screen-up axis in device coordinates for the current display rotation. */
export function screenUpInDevice(angleDeg: number): Vec3 {
  const angle = normalizeHeadingDeg(angleDeg)
  if (angle >= 45 && angle < 135) return { x: 1, y: 0, z: 0 }
  if (angle >= 135 && angle < 225) return { x: 0, y: -1, z: 0 }
  if (angle >= 225 && angle < 315) return { x: -1, y: 0, z: 0 }
  return { x: 0, y: 1, z: 0 }
}

export function headingFromEarthVector(v: Vec3): number | null {
  const horiz = Math.hypot(v.x, v.y)
  if (horiz < 0.18) return null
  return normalizeHeadingDeg((Math.atan2(v.x, v.y) * 180) / Math.PI)
}

export function elevationFromEarthVector(v: Vec3): number {
  const horiz = Math.hypot(v.x, v.y)
  return (Math.atan2(v.z, horiz) * 180) / Math.PI
}

export function tiltCompensatedHeadingDeg(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngleDeg = 0,
): number | null {
  const earth = apply(deviceToEarthMatrix(alpha, beta, gamma), screenUpInDevice(screenAngleDeg))
  return headingFromEarthVector(earth)
}

function normalizeVec(v: Vec3): Vec3 | null {
  const len = Math.hypot(v.x, v.y, v.z)
  if (len < 1e-6) return null
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

/** Direction out the back of the phone, in horizon az/el. */
export function lookDirectionFromOrientation(
  alpha: number,
  beta: number,
  gamma: number,
): { azimuthDeg: number; elevationDeg: number } | null {
  const earth = apply(deviceToEarthMatrix(alpha, beta, gamma), { x: 0, y: 0, z: -1 })
  const azimuthDeg = headingFromEarthVector(earth)
  if (azimuthDeg == null) return null
  return {
    azimuthDeg,
    elevationDeg: Math.max(0, Math.min(90, elevationFromEarthVector(earth))),
  }
}

/**
 * Overhead heading: screen-up projected on the horizon.
 * When the phone is upright and screen-up points at the sky, use the facing direction.
 */
export function overheadHeadingDeg(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngleDeg = 0,
): number | null {
  const screen = tiltCompensatedHeadingDeg(alpha, beta, gamma, screenAngleDeg)
  if (screen != null) return screen
  return lookDirectionFromOrientation(alpha, beta, gamma)?.azimuthDeg ?? null
}

/** Roll of the screen relative to the local sky-up direction, degrees. */
export function screenRollDeg(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngleDeg = 0,
): number {
  const matrix = deviceToEarthMatrix(alpha, beta, gamma)
  const look = normalizeVec(apply(matrix, { x: 0, y: 0, z: -1 }))
  const screenUp = normalizeVec(apply(matrix, screenUpInDevice(screenAngleDeg)))
  if (!look || !screenUp) return 0

  const worldUp = { x: 0, y: 0, z: 1 }
  const projected = {
    x: worldUp.x - look.x * dot(worldUp, look),
    y: worldUp.y - look.y * dot(worldUp, look),
    z: worldUp.z - look.z * dot(worldUp, look),
  }
  const skyUp = normalizeVec(projected) ?? { x: 0, y: 1, z: 0 }
  const right = normalizeVec(cross(look, skyUp)) ?? { x: 1, y: 0, z: 0 }
  return (Math.atan2(dot(screenUp, right), dot(screenUp, skyUp)) * 180) / Math.PI
}

export function boresightFromOrientation(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngleDeg = 0,
): Boresight | null {
  const look = lookDirectionFromOrientation(alpha, beta, gamma)
  if (!look) return null
  return {
    ...look,
    rollDeg: screenRollDeg(alpha, beta, gamma, screenAngleDeg),
  }
}

type CompassEvent = DeviceOrientationEvent & {
  webkitCompassHeading?: number
  webkitCompassAccuracy?: number
  absolute?: boolean
}

export function iosCompassHeading(e: DeviceOrientationEvent): number | null {
  const ios = e as CompassEvent
  if (typeof ios.webkitCompassHeading !== 'number' || Number.isNaN(ios.webkitCompassHeading)) {
    return null
  }
  if (typeof ios.webkitCompassAccuracy === 'number' && ios.webkitCompassAccuracy < 0) {
    return null
  }
  return normalizeHeadingDeg(ios.webkitCompassHeading + screenOrientationAngle())
}

export function readDeviceAngles(
  e: DeviceOrientationEvent,
): { alpha: number; beta: number; gamma: number } | null {
  if (e.alpha == null || e.beta == null || e.gamma == null) return null
  if (Number.isNaN(e.alpha) || Number.isNaN(e.beta) || Number.isNaN(e.gamma)) return null
  return { alpha: e.alpha, beta: e.beta, gamma: e.gamma }
}

export function isAbsoluteOrientationEvent(e: DeviceOrientationEvent): boolean {
  return (e as CompassEvent).absolute === true
}

/**
 * Pick the compass target for overhead mode.
 * iOS webkitCompassHeading is already north-referenced; gyro alpha there is not.
 */
export function fusedHeadingTargetDeg(
  relativeHeading: number | null,
  iosCompassDeg: number | null,
  absoluteCompassDeg: number | null,
  compassOffsetDeg: number | null,
): number | null {
  if (iosCompassDeg != null) return iosCompassDeg
  if (relativeHeading != null && absoluteCompassDeg != null) {
    const measured = shortestHeadingDeltaDeg(relativeHeading, absoluteCompassDeg)
    const offset = compassOffsetDeg == null ? measured : compassOffsetDeg
    return normalizeHeadingDeg(relativeHeading + offset)
  }
  if (relativeHeading != null && compassOffsetDeg != null) {
    return normalizeHeadingDeg(relativeHeading + compassOffsetDeg)
  }
  if (relativeHeading != null) return relativeHeading
  return absoluteCompassDeg
}