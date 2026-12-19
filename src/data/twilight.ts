import {
  Body,
  Horizon,
  Equator,
  SearchAltitude,
  SearchRiseSet,
  Observer as AstroObserverClass,
} from 'astronomy-engine'
import type { Observer } from '../types'
import { toAstroObserver } from './celestial'

export type TwilightEventKind =
  | 'sunrise'
  | 'sunset'
  | 'civilDawn'
  | 'civilDusk'
  | 'nauticalDawn'
  | 'nauticalDusk'
  | 'astroDawn'
  | 'astroDusk'

export type TwilightEvent = {
  kind: TwilightEventKind
  ms: number
  label: string
}

export type SunPhase =
  | 'day'
  | 'civil'
  | 'nautical'
  | 'astronomical'
  | 'night'

const EVENT_SPECS: {
  kind: TwilightEventKind
  label: string
  search: (
    obs: AstroObserverClass,
    cursor: Date,
    limitDays: number,
  ) => { date: Date } | null
}[] = [
  {
    kind: 'sunrise',
    label: 'Sunrise',
    search: (obs, cursor, limit) => {
      const t = SearchRiseSet(Body.Sun, obs, +1, cursor, limit)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'sunset',
    label: 'Sunset',
    search: (obs, cursor, limit) => {
      const t = SearchRiseSet(Body.Sun, obs, -1, cursor, limit)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'civilDawn',
    label: 'Civil dawn',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, +1, cursor, limit, -6)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'civilDusk',
    label: 'Civil dusk',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, -1, cursor, limit, -6)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'nauticalDawn',
    label: 'Nautical dawn',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, +1, cursor, limit, -12)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'nauticalDusk',
    label: 'Nautical dusk',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, -1, cursor, limit, -12)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'astroDawn',
    label: 'Astro dawn',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, +1, cursor, limit, -18)
      return t ? { date: t.date } : null
    },
  },
  {
    kind: 'astroDusk',
    label: 'Astro dusk',
    search: (obs, cursor, limit) => {
      const t = SearchAltitude(Body.Sun, obs, -1, cursor, limit, -18)
      return t ? { date: t.date } : null
    },
  },
]

function collectKind(
  obs: AstroObserverClass,
  startMs: number,
  endMs: number,
  spec: (typeof EVENT_SPECS)[number],
): TwilightEvent[] {
  const out: TwilightEvent[] = []
  let cursor = new Date(startMs - 60_000)
  const windowDays = Math.min(60, Math.ceil((endMs - startMs) / 86_400_000) + 2)

  for (let i = 0; i < 40; i++) {
    const hit = spec.search(obs, cursor, windowDays)
    if (!hit) break
    const ms = hit.date.getTime()
    if (ms > endMs) break
    if (ms >= startMs) {
      out.push({ kind: spec.kind, ms, label: spec.label })
    }
    cursor = new Date(ms + 30_000)
  }
  return out
}

export function computeTwilightEvents(
  observer: Observer,
  startMs: number,
  endMs: number,
): TwilightEvent[] {
  const obs = toAstroObserver(observer)
  const all: TwilightEvent[] = []
  for (const spec of EVENT_SPECS) {
    all.push(...collectKind(obs, startMs, endMs, spec))
  }
  all.sort((a, b) => a.ms - b.ms || a.label.localeCompare(b.label))
  return all
}

export function sunAltitudeDeg(observer: Observer, date: Date): number {
  const obs = toAstroObserver(observer)
  const equ = Equator(Body.Sun, date, obs, true, true)
  const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
  return hor.altitude
}

export function classifySunPhase(sunAltDeg: number): SunPhase {
  if (sunAltDeg > 0) return 'day'
  if (sunAltDeg > -6) return 'civil'
  if (sunAltDeg > -12) return 'nautical'
  if (sunAltDeg > -18) return 'astronomical'
  return 'night'
}

export function sunPhaseLabel(phase: SunPhase): string {
  switch (phase) {
    case 'day':
      return 'Daylight'
    case 'civil':
      return 'Civil twilight'
    case 'nautical':
      return 'Nautical twilight'
    case 'astronomical':
      return 'Astronomical twilight'
    case 'night':
      return 'Astronomical night'
  }
}

export type TwilightBand = { phase: SunPhase; startMs: number; endMs: number }

export function computeTwilightBands(
  observer: Observer,
  startMs: number,
  endMs: number,
  steps = 48,
): TwilightBand[] {
  const span = endMs - startMs
  if (span <= 0) return []
  const bands: TwilightBand[] = []
  let currentPhase: SunPhase | null = null
  let bandStart = startMs

  for (let i = 0; i <= steps; i++) {
    const ms = i === steps ? endMs : startMs + (span * i) / steps
    const phase = classifySunPhase(sunAltitudeDeg(observer, new Date(ms)))
    if (currentPhase === null) {
      currentPhase = phase
      bandStart = startMs
      continue
    }
    if (phase !== currentPhase || i === steps) {
      bands.push({ phase: currentPhase, startMs: bandStart, endMs: ms })
      currentPhase = phase
      bandStart = ms
    }
  }
  return bands
}

export function twilightBandClass(phase: SunPhase): string {
  switch (phase) {
    case 'day':
      return 'twilight-band-day'
    case 'civil':
      return 'twilight-band-civil'
    case 'nautical':
      return 'twilight-band-nautical'
    case 'astronomical':
      return 'twilight-band-astro'
    case 'night':
      return 'twilight-band-night'
  }
}