import type { SkyTarget } from '../types'
import { formatPeriod, orbitalPeriodMinutes } from './astroFormat'

export type NoradMeta = {
  objectId: string
  inclinationDeg: number
  eccentricity: number
  periodMin: number | null
  catalogGroup?: string
}

const EARTH_RADIUS_KM = 6371.008
const MU_KM3_S2 = 398_600.4418

function catalogGroupFromName(name: string): string | undefined {
  const n = name.toUpperCase()
  if (/STARLINK/.test(n)) return 'starlink'
  if (/ONEWEB/.test(n)) return 'oneweb'
  if (/\bGPS\b|NAVSTAR/.test(n)) return 'gps-ops'
  if (/GALILEO/.test(n)) return 'galileo'
  if (/NOAA|GOES|METOP/.test(n)) return 'weather'
  return undefined
}

function formatCatalogGroup(group: string): string {
  const map: Record<string, string> = {
    stations: 'Space stations',
    visual: 'Bright satellites',
    starlink: 'Starlink',
    oneweb: 'OneWeb',
    weather: 'Weather & Earth science',
    'gps-ops': 'GPS operations',
    galileo: 'Galileo',
    science: 'Science missions',
    resource: 'Resource / communications',
    'last-30-days': 'Launched (last 30 days)',
  }
  return map[group] ?? group.replace(/-/g, ' ')
}

/** Circular orbit altitude from period (minutes). */
export function altitudeKmFromPeriod(periodMin: number): number | null {
  if (!Number.isFinite(periodMin) || periodMin <= 0) return null
  const tSec = periodMin * 60
  const a = ((MU_KM3_S2 * tSec * tSec) / (4 * Math.PI * Math.PI)) ** (1 / 3)
  const h = a - EARTH_RADIUS_KM
  return Number.isFinite(h) && h > 0 ? h : null
}

export function parseNoradMeta(rec: Record<string, unknown>): NoradMeta | null {
  const norad = Number(rec.NORAD_CAT_ID ?? rec.norad_cat_id)
  if (!Number.isFinite(norad)) return null
  const mm = Number(rec.MEAN_MOTION)
  const groupRaw = rec.CATALOG_GROUP ?? rec.catalogGroup
  return {
    objectId: String(rec.OBJECT_ID ?? rec.object_id ?? ''),
    inclinationDeg: Number(rec.INCLINATION ?? rec.inclination),
    eccentricity: Number(rec.ECCENTRICITY ?? rec.eccentricity),
    periodMin: orbitalPeriodMinutes(mm),
    catalogGroup:
      typeof groupRaw === 'string' && groupRaw.length > 0 ? groupRaw : undefined,
  }
}

type SatClass = {
  subtitle: string
  description: string
  type: string
}

const ISS_NORAD = 25544

function classifySatellite(
  name: string,
  norad: number,
  periodMin: number | null,
  catalogGroup?: string,
): SatClass {
  const n = name.toUpperCase()
  if (/R\/B|ROCKET BODY|\bDEB\b|DEBRIS/i.test(name)) {
    return {
      subtitle: 'Orbital debris · Rocket stage or fragment',
      description:
        'Tracked debris or spent rocket body in Earth orbit. Elements come from public catalogs; brightness varies with size and attitude.',
      type: 'Debris / rocket body',
    }
  }
  if (norad === ISS_NORAD || /ISS|ZARYA/.test(n)) {
    return {
      subtitle: 'Low Earth Orbit · Space station',
      description:
        'The International Space Station is a crewed laboratory in low Earth orbit. It is often the brightest human-made object in the night sky when it passes overhead.',
      type: 'Space station',
    }
  }
  if (catalogGroup === 'stations') {
    return {
      subtitle: 'Low Earth Orbit · Space station',
      description: 'Crewed or operational space station tracked from published orbital elements.',
      type: 'Space station',
    }
  }
  if (/TIANGONG|CSS|TIANHE|WENTIAN|MENGTIAN/.test(n)) {
    return {
      subtitle: 'Low Earth Orbit · Space station',
      description: 'Chinese modular space station in low Earth orbit.',
      type: 'Space station',
    }
  }
  if (catalogGroup === 'starlink' || /STARLINK/.test(n)) {
    return {
      subtitle: 'Starlink · Low Earth Orbit',
      description:
        'SpaceX Starlink broadband satellite. Large deployments can appear as a train of spots shortly after launch.',
      type: 'Communications · Starlink',
    }
  }
  if (catalogGroup === 'oneweb' || /ONEWEB/.test(n)) {
    return {
      subtitle: 'OneWeb · Low Earth Orbit',
      description: 'OneWeb broadband constellation satellite.',
      type: 'Communications · OneWeb',
    }
  }
  if (/\bGPS\b|NAVSTAR|GLONASS|GALILEO|BEIDOU|QZS|SBAS/.test(n)) {
    return {
      subtitle: 'Navigation · MEO',
      description: 'Satellite navigation spacecraft used for positioning and timing on Earth.',
      type: 'Navigation',
    }
  }
  if (
    catalogGroup === 'weather' ||
    /NOAA|GOES|METOP|METEOR|GCOM|SUOMI|AQUA|TERRA|JPSS|NPP/.test(n)
  ) {
    return {
      subtitle: 'Earth observation · Weather / climate',
      description: 'Environmental or weather monitoring satellite.',
      type: 'Earth observation',
    }
  }
  if (/HST|HUBBLE|TESS|KEPLER|CHANDRA|XMM|WEB|TELESCOPE|ASTRO|INTEGRAL|FERMI/.test(n)) {
    return {
      subtitle: 'Science · Observatory',
      description: 'Space-based observatory or science mission.',
      type: 'Science',
    }
  }
  if (periodMin != null && periodMin > 20 * 60) {
    return {
      subtitle: 'Geostationary · High orbit',
      description: 'Satellite in a high Earth orbit, often geostationary communications or weather.',
      type: 'High orbit',
    }
  }
  if (periodMin != null && periodMin > 12 * 60) {
    return {
      subtitle: 'Medium Earth Orbit',
      description: 'Satellite in medium Earth orbit.',
      type: 'MEO',
    }
  }
  return {
    subtitle: 'Low Earth Orbit',
    description: 'Artificial satellite tracked from published orbital elements (TLE/OMM).',
    type: 'Orbiter',
  }
}

export function enrichSatelliteTarget(
  base: Omit<SkyTarget, 'subtitle' | 'description' | 'details'> & {
    norad: number
    rangeKm: number
    speedKmh: number
  },
  meta: NoradMeta | undefined,
  formatAzEl: (az: number, el: number) => string,
): SkyTarget {
  const { norad, rangeKm, speedKmh, ...rest } = base
  const periodMin = meta?.periodMin ?? null
  const catalogGroup = meta?.catalogGroup ?? catalogGroupFromName(rest.label)
  const info = classifySatellite(rest.label, norad, periodMin, catalogGroup)

  const details: { label: string; value: string }[] = [
    { label: 'NORAD ID', value: String(norad) },
  ]
  if (meta?.objectId) details.push({ label: 'Int’l designator', value: meta.objectId })
  if (catalogGroup) details.push({ label: 'Catalog', value: formatCatalogGroup(catalogGroup) })
  details.push({ label: 'Mission type', value: info.type })
  details.push({ label: 'Slant range', value: `${Math.round(rangeKm)} km` })
  const altKm = periodMin != null ? altitudeKmFromPeriod(periodMin) : null
  if (altKm != null) {
    details.push({ label: 'Approx. altitude', value: `${Math.round(altKm)} km` })
  }
  if (Number.isFinite(meta?.inclinationDeg)) {
    details.push({ label: 'Inclination', value: `${meta!.inclinationDeg.toFixed(2)}°` })
  }
  if (periodMin != null) {
    details.push({ label: 'Orbital period', value: formatPeriod(periodMin) })
  }
  if (Number.isFinite(meta?.eccentricity)) {
    details.push({ label: 'Eccentricity', value: meta!.eccentricity.toFixed(6) })
  }
  details.push({ label: 'Speed', value: `${Math.round(speedKmh).toLocaleString()} km/h` })

  return {
    ...rest,
    badge: `${Math.round(rangeKm)} km`,
    subtitle: info.subtitle,
    m1Label: 'Orbital speed',
    m1Val: `${Math.round(speedKmh).toLocaleString()} km/h`,
    m2Label: 'Azimuth / El',
    m2Val: formatAzEl(rest.azimuthDeg, rest.elevationDeg),
    note: `NORAD ${norad}`,
    description: info.description,
    details,
  }
}