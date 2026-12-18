import {
  Body,
  type Observer,
  Horizon,
  Equator,
  Illumination,
  Observer as AstroObserverClass,
} from 'astronomy-engine'
import starsCatalog from '../catalog/stars.json'
import constellationPolylines from '../catalog/constellation-lines.json'
import type { Observer as AppObserver, SkyTarget } from '../types'
import { formatAzEl } from '../sky/project'

type StarRecord = {
  id: string
  hip: number
  ra: number
  dec: number
  mag: number
  name?: string
}

const PLANETS: { body: Body; id: string; label: string }[] = [
  { body: Body.Mercury, id: 'planet-mercury', label: 'Mercury' },
  { body: Body.Venus, id: 'planet-venus', label: 'Venus' },
  { body: Body.Mars, id: 'planet-mars', label: 'Mars' },
  { body: Body.Jupiter, id: 'planet-jupiter', label: 'Jupiter' },
  { body: Body.Saturn, id: 'planet-saturn', label: 'Saturn' },
]

export function toAstroObserver(o: AppObserver): Observer {
  return new AstroObserverClass(o.lat, o.lon, o.altM)
}

export function computeStars(observer: AppObserver, date: Date): SkyTarget[] {
  const obs = toAstroObserver(observer)
  const stars = starsCatalog as StarRecord[]
  const out: SkyTarget[] = []
  for (const star of stars) {
    const hor = Horizon(date, obs, star.ra, star.dec, 'normal')
    if (hor.altitude <= 0) continue
    const name = star.name ?? `HIP ${star.hip}`
    out.push({
      id: `star-${star.id}`,
      kind: 'star',
      label: name,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${star.mag >= 0 ? '+' : ''}${star.mag.toFixed(2)} mag`,
      subtitle: star.name ? 'Bright star' : 'Star',
      m1Label: 'Magnitude',
      m1Val: star.mag.toFixed(2),
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      note: `HIP ${star.hip}`,
    })
  }
  return out
}

export function computeConstellationSegments(
  observer: AppObserver,
  date: Date,
): { id: string; points: { az: number; el: number }[]; visible: boolean }[] {
  const obs = toAstroObserver(observer)
  const byId = new Map((starsCatalog as StarRecord[]).map((s) => [s.id, s]))
  const polylines = constellationPolylines as string[][]

  return polylines.map((chain, i) => {
    const coords: { az: number; el: number }[] = []
    for (const sid of chain) {
      const star = byId.get(sid)
      if (!star) continue
      const hor = Horizon(date, obs, star.ra, star.dec, 'normal')
      coords.push({ az: hor.azimuth, el: hor.altitude })
    }
    const anyAbove = coords.some((c) => c.el > 0)
    return {
      id: `const-${i}`,
      points: coords.map((c) => ({ az: c.az, el: c.el })),
      visible: anyAbove,
    }
  })
}

export function computePlanetsAndLuminaries(observer: AppObserver, date: Date): SkyTarget[] {
  const obs = toAstroObserver(observer)
  const out: SkyTarget[] = []

  for (const { body, id, label } of PLANETS) {
    const equ = Equator(body, date, obs, true, true)
    const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
    if (hor.altitude <= 0) continue
    const ill = Illumination(body, date)
    const mag = ill.mag
    out.push({
      id,
      kind: 'planet',
      label,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${mag >= 0 ? '+' : ''}${mag.toFixed(1)} mag`,
      subtitle: `Planet · ${body}`,
      m1Label: 'Illumination',
      m1Val: `${(ill.phase_fraction * 100).toFixed(0)}%`,
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      note: `Distance ${ill.geo_dist.toFixed(2)} AU`,
    })
  }

  for (const body of [Body.Sun, Body.Moon] as const) {
    const equ = Equator(body, date, obs, true, true)
    const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
    if (hor.altitude <= 0) continue
    const kind = body === Body.Sun ? 'sun' : 'moon'
    const ill = Illumination(body, date)
    out.push({
      id: kind,
      kind,
      label: body === Body.Sun ? 'Sun' : 'Moon',
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: body === Body.Moon ? `${ill.mag.toFixed(1)} mag` : undefined,
      subtitle: body === Body.Sun ? 'Daylight' : 'Earth satellite',
      m1Label: 'Phase',
      m1Val: `${(ill.phase_fraction * 100).toFixed(0)}%`,
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
    })
  }

  return out
}

export function sunAltitude(observer: AppObserver, date: Date): number {
  const obs = toAstroObserver(observer)
  const equ = Equator(Body.Sun, date, obs, true, true)
  const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
  return hor.altitude
}
