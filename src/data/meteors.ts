import showers from '../catalog/meteor-showers.json'
import type { Observer, SkyTarget } from '../types'
import { Horizon } from 'astronomy-engine'
import { toAstroObserver } from './celestial'
import { formatAzEl } from '../sky/project'

type ShowerRecord = {
  id: string
  name: string
  radiantRa: number
  radiantDec: number
  startMonth: number
  startDay: number
  endMonth: number
  endDay: number
  peakMonth: number
  peakDay: number
  zhr: number
}

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0)
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000)
}

function recordDoy(month: number, day: number, year: number): number {
  return dayOfYear(new Date(year, month - 1, day))
}

function inWindow(rec: ShowerRecord, d: Date): boolean {
  const y = d.getFullYear()
  const doy = dayOfYear(d)
  const start = recordDoy(rec.startMonth, rec.startDay, y)
  let end = recordDoy(rec.endMonth, rec.endDay, y)
  if (end < start) {
    return doy >= start || doy <= end
  }
  return doy >= start && doy <= end
}

function isPeakNight(rec: ShowerRecord, d: Date): boolean {
  const y = d.getFullYear()
  const peak = recordDoy(rec.peakMonth, rec.peakDay, y)
  return Math.abs(dayOfYear(d) - peak) <= 1
}

export function activeMeteorShowers(date: Date): ShowerRecord[] {
  return (showers as ShowerRecord[]).filter((s) => inWindow(s, date))
}

export function peakMeteorLine(date: Date): string | null {
  const peak = (showers as ShowerRecord[]).find((s) => inWindow(s, date) && isPeakNight(s, date))
  if (!peak) return null
  return `${peak.name} peak tonight · ZHR ~${peak.zhr}`
}

export function computeMeteorTargets(observer: Observer, date: Date): SkyTarget[] {
  const obs = toAstroObserver(observer)
  return activeMeteorShowers(date).map((s) => {
    const hor = Horizon(date, obs, s.radiantRa, s.radiantDec, 'normal')
    return {
      id: `meteor-${s.id}`,
      kind: 'meteor' as const,
      label: s.name,
      azimuthDeg: hor.azimuth,
      elevationDeg: Math.max(0, hor.altitude),
      subtitle: 'Meteor shower radiant',
      badge: `ZHR ${s.zhr}`,
      m1Label: 'Peak',
      m1Val: `${s.peakMonth}/${s.peakDay}`,
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      description: `${s.name} radiant. Best activity near the peak night.`,
      details: [
        { label: 'ZHR', value: String(s.zhr) },
        { label: 'Active', value: `${s.startMonth}/${s.startDay}–${s.endMonth}/${s.endDay}` },
      ],
    }
  })
}