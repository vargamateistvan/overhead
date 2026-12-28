import {
  Body,
  Ecliptic,
  EquatorFromVector,
  HelioVector,
  Horizon,
  MakeTime,
  RotateVector,
  Rotation_ECL_EQJ,
  Vector,
} from 'astronomy-engine'
import type { Observer, SkyTarget } from '../types'
import { toAstroObserver } from './celestial'
import { formatAzEl } from '../sky/project'

export type CometRecord = {
  id: string
  name: string
  magnitude: number
  T: string
  q: number
  e: number
  i: number
  om: number
  w: number
}

const DEG = Math.PI / 180

function solveEccentric(M: number, e: number): number {
  let E = M
  for (let j = 0; j < 14; j++) E = M + e * Math.sin(E)
  return E
}

function heliocentricEcliptic(
  rec: CometRecord,
  date: Date,
): { x: number; y: number; z: number } | null {
  const tP = Date.parse(rec.T)
  if (!Number.isFinite(tP)) return null
  const days = (date.getTime() - tP) / 86_400_000
  if (rec.e >= 1) return null
  const a = rec.q / (1 - rec.e)
  const n = Math.sqrt(1 / (a * a * a))
  const M = n * days
  const E = solveEccentric(M, rec.e)
  const nu = 2 * Math.atan2(
    Math.sqrt(1 + rec.e) * Math.sin(E / 2),
    Math.sqrt(1 - rec.e) * Math.cos(E / 2),
  )
  const rTrue = (a * (1 - rec.e * rec.e)) / (1 + rec.e * Math.cos(nu))
  const xO = rTrue * Math.cos(nu)
  const yO = rTrue * Math.sin(nu)
  const i = rec.i * DEG
  const om = rec.om * DEG
  const w = rec.w * DEG
  const cosO = Math.cos(om)
  const sinO = Math.sin(om)
  const cosW = Math.cos(w)
  const sinW = Math.sin(w)
  const cosI = Math.cos(i)
  const sinI = Math.sin(i)
  const x = xO * (cosO * cosW - sinO * sinW * cosI) - yO * (cosO * sinW + sinO * cosW * cosI)
  const y = xO * (sinO * cosW + cosO * sinW * cosI) - yO * (sinO * sinW - cosO * cosW * cosI)
  const z = xO * sinW * sinI + yO * cosW * sinI
  return { x, y, z }
}

export function cometHorizon(
  rec: CometRecord,
  observer: Observer,
  date: Date,
): { azimuth: number; altitude: number } | null {
  const helio = heliocentricEcliptic(rec, date)
  if (!helio) return null
  const time = MakeTime(date)
  const cVec = new Vector(helio.x, helio.y, helio.z, time)
  const earthEq = HelioVector(Body.Earth, date)
  const earthEcl = Ecliptic(earthEq).vec
  const relEcl = new Vector(cVec.x - earthEcl.x, cVec.y - earthEcl.y, cVec.z - earthEcl.z, time)
  const geoEqj = RotateVector(Rotation_ECL_EQJ(), relEcl)
  const eq = EquatorFromVector(geoEqj)
  const obs = toAstroObserver(observer)
  const hor = Horizon(date, obs, eq.ra, eq.dec, 'normal')
  return { azimuth: hor.azimuth, altitude: hor.altitude }
}

export function computeCometTargets(
  observer: Observer,
  date: Date,
  records: CometRecord[],
): SkyTarget[] {
  const out: SkyTarget[] = []
  for (const rec of records) {
    const hor = cometHorizon(rec, observer, date)
    if (!hor || hor.altitude <= 0) continue
    const ec = rec.e
    const orbitClass =
      ec >= 1 ? 'Hyperbolic' : ec >= 0.8 ? 'Near-parabolic' : ec >= 0.2 ? 'Elliptical' : 'Short-period'
    out.push({
      id: `comet-${rec.id}`,
      kind: 'comet',
      label: rec.name,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${rec.magnitude.toFixed(1)} mag`,
      subtitle: `Comet · ${orbitClass}`,
      m1Label: 'Magnitude',
      m1Val: rec.magnitude.toFixed(1),
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      description: `${rec.name} position computed from Minor Planet Center orbital elements. Brightness and tail visibility change quickly near perihelion.`,
      details: [
        { label: 'Predicted mag', value: rec.magnitude.toFixed(1) },
        { label: 'Perihelion (T)', value: rec.T.slice(0, 16).replace('T', ' ') + ' UTC' },
        { label: 'Perihelion distance q', value: `${rec.q.toFixed(3)} AU` },
        { label: 'Eccentricity', value: rec.e.toFixed(5) },
        { label: 'Inclination', value: `${rec.i.toFixed(2)}°` },
        { label: 'Orbit type', value: orbitClass },
      ],
      note: `MPC ${rec.id}`,
    })
  }
  return out
}