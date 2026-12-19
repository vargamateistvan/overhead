import { Horizon, Equator, Body, Illumination } from 'astronomy-engine'
import type { Observer } from '../types'
import { toAstroObserver } from './celestial'

const NGP_RA = (192.85948 * Math.PI) / 180
const NGP_DEC = (27.12825 * Math.PI) / 180
const L0 = (32.93192 * Math.PI) / 180

function galacticToEquatorial(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const l = (lDeg * Math.PI) / 180
  const b = (bDeg * Math.PI) / 180
  const sinDec =
    Math.sin(b) * Math.sin(NGP_DEC) + Math.cos(b) * Math.cos(NGP_DEC) * Math.cos(l - L0)
  const dec = Math.asin(sinDec)
  const y = Math.sin(l - L0) * Math.cos(b) * Math.cos(NGP_DEC)
  const x = Math.cos(b) * Math.sin(NGP_DEC) - Math.sin(b) * Math.cos(NGP_DEC) * Math.cos(l - L0)
  const ra = Math.atan2(y, x) + NGP_RA
  return { ra: ((ra * 180) / Math.PI + 360) % 360, dec: (dec * 180) / Math.PI }
}

export function computeMilkyWayPolyline(
  observer: Observer,
  date: Date,
  steps = 36,
): { az: number; el: number }[] {
  const obs = toAstroObserver(observer)
  const pts: { az: number; el: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const l = (i / steps) * 360
    const { ra, dec } = galacticToEquatorial(l, 0)
    const hor = Horizon(date, obs, ra, dec, 'normal')
    if (hor.altitude > -2) pts.push({ az: hor.azimuth, el: Math.max(0, hor.altitude) })
  }
  return pts
}

export function milkyWayVisible(sunAltDeg: number, moonAltDeg: number, moonLitPct: number): boolean {
  if (sunAltDeg > -12) return false
  if (moonAltDeg > 25 && moonLitPct > 70) return false
  return true
}

export function moonAltitudeAndLit(
  observer: Observer,
  date: Date,
): { alt: number; litPct: number } {
  const obs = toAstroObserver(observer)
  const equ = Equator(Body.Moon, date, obs, true, true)
  const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
  const ill = Illumination(Body.Moon, date)
  return { alt: hor.altitude, litPct: ill.phase_fraction * 100 }
}