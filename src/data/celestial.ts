import {
  Body,
  type Observer,
  Horizon,
  Equator,
  Illumination,
  MoonPhase,
  Observer as AstroObserverClass,
} from 'astronomy-engine'
import starsCatalog from '../catalog/stars.json'
import constellationPolylines from '../catalog/constellation-lines.json'
import constellationLabelCatalog from '../catalog/constellation-labels.json'
import type { Observer as AppObserver, SkyTarget } from '../types'
import { formatAzEl } from '../sky/project'
import { formatDecDeg, formatRaHours } from './astroFormat'
import { constellationName, getConstellationInspector } from './constellationInfo'

type StarRecord = {
  id: string
  hip: number
  ra: number
  dec: number
  mag: number
  name?: string
  constellation?: string
  bayer?: string
  hd?: string
}

const PLANETS: { body: Body; id: string; label: string }[] = [
  { body: Body.Mercury, id: 'planet-mercury', label: 'Mercury' },
  { body: Body.Venus, id: 'planet-venus', label: 'Venus' },
  { body: Body.Mars, id: 'planet-mars', label: 'Mars' },
  { body: Body.Jupiter, id: 'planet-jupiter', label: 'Jupiter' },
  { body: Body.Saturn, id: 'planet-saturn', label: 'Saturn' },
  { body: Body.Uranus, id: 'planet-uranus', label: 'Uranus' },
  { body: Body.Neptune, id: 'planet-neptune', label: 'Neptune' },
  { body: Body.Pluto, id: 'planet-pluto', label: 'Pluto' },
]

type BodyFacts = {
  subtitle: string
  description: string
  details: { label: string; value: string }[]
}

const BODY_FACTS: Record<string, BodyFacts> = {
  'planet-mercury': {
    subtitle: 'Rocky planet · closest to the Sun',
    description:
      'Mercury is a airless, cratered world with extreme temperatures. It is only visible low in twilight.',
    details: [
      { label: 'Type', value: 'Terrestrial' },
      { label: 'Diameter', value: '4,879 km' },
      { label: 'Day length', value: '59 Earth days' },
      { label: 'Year', value: '88 Earth days' },
      { label: 'Moons', value: '0' },
    ],
  },
  'planet-venus': {
    subtitle: 'Rocky planet · thick CO₂ clouds',
    description:
      'Venus is wrapped in bright sulfuric-acid clouds. It often appears as the brilliant “evening star” or “morning star.”',
    details: [
      { label: 'Type', value: 'Terrestrial' },
      { label: 'Diameter', value: '12,104 km' },
      { label: 'Day length', value: '243 Earth days (retrograde)' },
      { label: 'Year', value: '225 Earth days' },
      { label: 'Moons', value: '0' },
    ],
  },
  'planet-mars': {
    subtitle: 'Rocky planet · the Red Planet',
    description:
      'Mars is a cold desert world with iron-rich dust, giant volcanoes, and polar ice caps visible in telescopes.',
    details: [
      { label: 'Type', value: 'Terrestrial' },
      { label: 'Diameter', value: '6,779 km' },
      { label: 'Day length', value: '24.6 hours' },
      { label: 'Year', value: '687 Earth days' },
      { label: 'Moons', value: 'Phobos, Deimos' },
    ],
  },
  'planet-jupiter': {
    subtitle: 'Gas giant · largest planet',
    description:
      'Jupiter is a stormy ball of hydrogen and helium. The Great Red Spot is a centuries-old giant storm.',
    details: [
      { label: 'Type', value: 'Gas giant' },
      { label: 'Diameter', value: '139,820 km' },
      { label: 'Day length', value: '~10 hours' },
      { label: 'Year', value: '12 Earth years' },
      { label: 'Notable moons', value: 'Io, Europa, Ganymede, Callisto' },
    ],
  },
  'planet-saturn': {
    subtitle: 'Gas giant · ringed world',
    description:
      'Saturn’s rings are made of countless ice and rock particles. Ring tilt changes slowly as Saturn orbits the Sun.',
    details: [
      { label: 'Type', value: 'Gas giant' },
      { label: 'Diameter', value: '116,460 km' },
      { label: 'Day length', value: '~10.7 hours' },
      { label: 'Year', value: '29 Earth years' },
      { label: 'Largest moon', value: 'Titan' },
    ],
  },
  'planet-uranus': {
    subtitle: 'Ice giant · tilted on its side',
    description:
      'Uranus is an icy world with a muted teal disk in telescopes. At best it is faintly visible to the naked eye under dark skies.',
    details: [
      { label: 'Type', value: 'Ice giant' },
      { label: 'Diameter', value: '50,724 km' },
      { label: 'Day length', value: '~17 hours' },
      { label: 'Year', value: '84 Earth years' },
      { label: 'Largest moons', value: 'Titania, Oberon' },
    ],
  },
  'planet-neptune': {
    subtitle: 'Ice giant · deep blue',
    description:
      'Neptune is the farthest major planet, usually needing binoculars or a telescope. It shows a small blue disk when magnified.',
    details: [
      { label: 'Type', value: 'Ice giant' },
      { label: 'Diameter', value: '49,244 km' },
      { label: 'Day length', value: '~16 hours' },
      { label: 'Year', value: '165 Earth years' },
      { label: 'Largest moon', value: 'Triton' },
    ],
  },
  'planet-pluto': {
    subtitle: 'Dwarf planet · Kuiper belt',
    description:
      'Pluto is a small icy world in the outer solar system. It requires a large telescope to see; the dome marks its calculated position for observers who track it.',
    details: [
      { label: 'Type', value: 'Dwarf planet' },
      { label: 'Diameter', value: '2,376 km' },
      { label: 'Day length', value: '~6.4 days' },
      { label: 'Orbital period', value: '248 Earth years' },
      { label: 'Largest moon', value: 'Charon' },
    ],
  },
  sun: {
    subtitle: 'G-type main-sequence star',
    description:
      'Our Sun is a 4.6-billion-year-old star. It dominates daylight skies and drives weather and seasons on Earth.',
    details: [
      { label: 'Type', value: 'Yellow dwarf (G2V)' },
      { label: 'Diameter', value: '1.39 million km' },
      { label: 'Surface temp', value: '~5,500 °C' },
      { label: 'Distance', value: '1 AU (by definition)' },
      { label: 'Age', value: '~4.6 billion years' },
    ],
  },
  moon: {
    subtitle: 'Earth’s natural satellite',
    description:
      'The Moon is about one-quarter Earth’s diameter. Its phases come from changing sunlit angle as it orbits Earth.',
    details: [
      { label: 'Type', value: 'Rocky satellite' },
      { label: 'Diameter', value: '3,474 km' },
      { label: 'Mean distance', value: '~384,400 km' },
      { label: 'Orbital period', value: '27.3 days (sidereal)' },
      { label: 'Synodic month', value: '29.5 days (phases)' },
    ],
  },
}

function moonIsWaxing(date: Date): boolean {
  return MoonPhase(date) < 180
}

function phaseLabel(bodyKind: 'moon' | 'planet', phaseFraction: number, waxing: boolean): string {
  const lit = Math.round(phaseFraction * 100)
  if (bodyKind === 'moon') {
    if (lit <= 2) return 'New Moon'
    if (lit >= 98) return 'Full Moon'
    const quarter = lit >= 45 && lit <= 55
    if (quarter) return waxing ? 'First quarter' : 'Last quarter'
    if (waxing) return lit < 50 ? 'Waxing crescent' : 'Waxing gibbous'
    return lit < 50 ? 'Waning crescent' : 'Waning gibbous'
  }
  if (lit >= 98) return 'Nearly full'
  if (lit <= 5) return 'Near new (thin crescent)'
  return waxing ? `Crescent (${lit}% lit)` : `Gibbous (${lit}% lit)`
}

function kmFromAu(au: number): string {
  return `${Math.round(au * 149_597_870.7).toLocaleString()} km`
}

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
    const constName = constellationName(star.constellation)
    const subtitle = constName
      ? `${star.name ? 'Bright star' : 'Star'} · ${constName}`
      : star.name
        ? 'Bright star'
        : 'Star'
    const description = constName
      ? `${name} is a naked-eye star in ${constName} (${star.mag.toFixed(2)} mag apparent).`
      : `${name} is a naked-eye star at ${star.mag.toFixed(2)} mag apparent brightness.`
    const details: { label: string; value: string }[] = [
      { label: 'Apparent mag', value: star.mag.toFixed(2) },
      { label: 'Right ascension', value: formatRaHours(star.ra) },
      { label: 'Declination', value: formatDecDeg(star.dec) },
      { label: 'Hipparcos', value: String(star.hip) },
    ]
    if (star.constellation) {
      details.unshift({ label: 'Constellation', value: constName ?? star.constellation })
    }
    if (star.bayer && star.constellation) {
      details.push({ label: 'Bayer', value: `${star.bayer} ${star.constellation}` })
    }
    if (star.hd) details.push({ label: 'Henry Draper', value: star.hd })

    out.push({
      id: `star-${star.id}`,
      kind: 'star',
      hip: star.hip,
      label: name,
      magnitude: star.mag,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${star.mag >= 0 ? '+' : ''}${star.mag.toFixed(2)} mag`,
      subtitle,
      description,
      details,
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
  const polylines = constellationPolylines as [number, number][][]

  return polylines.map((chain, i) => {
    const coords: { az: number; el: number }[] = []
    for (const [ra, dec] of chain) {
      const hor = Horizon(date, obs, ra, dec, 'normal')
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

type ConstellationLabelRecord = { id: string; name: string; ra: number; dec: number }

function constellationLabelTargetId(row: ConstellationLabelRecord): string {
  const slug = row.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `const-label-${slug || row.id}`
}

export function computeConstellationLabels(observer: AppObserver, date: Date): SkyTarget[] {
  const obs = toAstroObserver(observer)
  const rows = constellationLabelCatalog as ConstellationLabelRecord[]
  const out: SkyTarget[] = []
  for (const row of rows) {
    const hor = Horizon(date, obs, row.ra, row.dec, 'normal')
    if (hor.altitude <= 0) continue
    const info = getConstellationInspector(row.id, row.name)
    out.push({
      id: constellationLabelTargetId(row),
      kind: 'constellation',
      label: row.name,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: row.id,
      subtitle: info.subtitle,
      description: info.description,
      details: info.details,
      m1Label: 'Right ascension',
      m1Val: formatRaHours(row.ra),
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      note: `IAU ${row.id}`,
    })
  }
  return out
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
    const waxing = ill.phase_angle > 90
    const facts = BODY_FACTS[id]
    const phaseName = phaseLabel('planet', ill.phase_fraction, waxing)
    out.push({
      id,
      kind: 'planet',
      label,
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${mag >= 0 ? '+' : ''}${mag.toFixed(1)} mag`,
      subtitle: facts?.subtitle ?? `Planet · ${body}`,
      m1Label: 'Phase',
      m1Val: phaseName,
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      note: `${ill.geo_dist.toFixed(2)} AU · ${mag.toFixed(1)} mag`,
      phaseFraction: ill.phase_fraction,
      waxing,
      ringTiltDeg: Number.isFinite(ill.ring_tilt) ? ill.ring_tilt : undefined,
      phaseLabel: phaseName,
      description: facts?.description,
      details: [
        { label: 'Illuminated', value: `${(ill.phase_fraction * 100).toFixed(0)}%` },
        { label: 'Distance', value: `${ill.geo_dist.toFixed(2)} AU` },
        { label: 'Heliocentric', value: `${ill.helio_dist.toFixed(2)} AU` },
        ...(Number.isFinite(ill.ring_tilt) ? [{ label: 'Ring tilt', value: `${ill.ring_tilt!.toFixed(1)}°` }] : []),
        ...(facts?.details ?? []),
      ],
    })
  }

  for (const body of [Body.Sun, Body.Moon] as const) {
    const equ = Equator(body, date, obs, true, true)
    const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
    if (hor.altitude <= 0) continue
    const kind = body === Body.Sun ? 'sun' : 'moon'
    const ill = Illumination(body, date)
    const facts = BODY_FACTS[kind]
    if (body === Body.Sun) {
      out.push({
        id: kind,
        kind,
        label: 'Sun',
        azimuthDeg: hor.azimuth,
        elevationDeg: hor.altitude,
        subtitle: facts?.subtitle ?? 'Daylight',
        m1Label: 'Altitude',
        m1Val: `${hor.altitude.toFixed(1)}°`,
        m2Label: 'Azimuth / El',
        m2Val: formatAzEl(hor.azimuth, hor.altitude),
        phaseFraction: 1,
        description: facts?.description,
        details: [
          { label: 'Solar distance', value: `${ill.geo_dist.toFixed(4)} AU` },
          ...(facts?.details ?? []),
        ],
        note: hor.altitude > 0 ? 'Above horizon' : 'Below horizon',
      })
      continue
    }

    const waxing = moonIsWaxing(date)
    const phaseName = phaseLabel('moon', ill.phase_fraction, waxing)
    out.push({
      id: kind,
      kind,
      label: 'Moon',
      azimuthDeg: hor.azimuth,
      elevationDeg: hor.altitude,
      badge: `${ill.mag.toFixed(1)} mag`,
      subtitle: facts?.subtitle ?? 'Earth satellite',
      m1Label: 'Phase',
      m1Val: phaseName,
      m2Label: 'Azimuth / El',
      m2Val: formatAzEl(hor.azimuth, hor.altitude),
      note: kmFromAu(ill.geo_dist),
      phaseFraction: ill.phase_fraction,
      waxing,
      phaseLabel: phaseName,
      description: facts?.description,
      details: [
        { label: 'Illuminated', value: `${(ill.phase_fraction * 100).toFixed(0)}%` },
        { label: 'Distance', value: kmFromAu(ill.geo_dist) },
        { label: 'Brightness', value: `${ill.mag.toFixed(1)} mag` },
        { label: 'Phase angle', value: `${ill.phase_angle.toFixed(1)}°` },
        ...(facts?.details ?? []),
      ],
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
