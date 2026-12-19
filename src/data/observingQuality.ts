import { Body, Equator, Horizon, Illumination } from 'astronomy-engine'
import type { Observer } from '../types'
import { toAstroObserver } from './celestial'
import type { ObservingConditions } from './observingConditions'
import { formatConditionsLine } from './observingConditions'

export function formatMoonImpactLine(observer: Observer, date: Date, isDay: boolean): string | null {
  if (isDay) return null
  const obs = toAstroObserver(observer)
  const equ = Equator(Body.Moon, date, obs, true, true)
  const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
  const ill = Illumination(Body.Moon, date)
  const lit = Math.round(ill.phase_fraction * 100)
  if (hor.altitude <= 0) return `Moon below horizon (${lit}% lit)`
  if (lit >= 85) return `Moon ${lit}% · faint sats hard`
  if (lit >= 50) return `Moon ${lit}% · bright sky`
  return `Moon ${lit}% lit`
}

export function formatObservingSummary(
  conditions: ObservingConditions | null,
  observer: Observer | null,
  simTime: Date,
  bortle: number | null,
): string | null {
  if (!conditions) return bortle != null ? `Bortle ~${bortle}` : null
  const base = formatConditionsLine(conditions)
  const parts: string[] = []
  if (base) parts.push(base)
  if (observer && !conditions.isDay) {
    const moon = formatMoonImpactLine(observer, simTime, false)
    if (moon) parts.push(moon)
  }
  if (bortle != null) parts.push(`Bortle ~${bortle}`)
  return parts.length > 0 ? parts.join(' · ') : null
}

export type RichObservingHints = {
  humid?: boolean
  windy?: boolean
}

export function richSeeingHints(conditions: ObservingConditions | null): RichObservingHints {
  if (!conditions || conditions.isDay) return {}
  const humid =
    conditions.relativeHumidityPct != null && conditions.relativeHumidityPct >= 80
  const windy = conditions.windSpeedMs != null && conditions.windSpeedMs >= 8
  return { humid, windy }
}

export function appendSeeingHints(line: string | null, conditions: ObservingConditions | null): string | null {
  if (!line || !conditions) return line
  const { humid, windy } = richSeeingHints(conditions)
  const parts = [line]
  if (humid) parts.push('humid')
  if (windy) parts.push('windy')
  return parts.length > 1 ? parts.join(' · ') : line
}