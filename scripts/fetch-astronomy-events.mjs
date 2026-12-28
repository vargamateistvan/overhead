/**
 * Notable sky events for the next ~18 months (eclipses, seasons, oppositions, meteor peaks).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  Body,
  EclipseKind,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  SearchGlobalSolarEclipse,
  SearchLunarEclipse,
  SearchRelativeLongitude,
  Seasons,
} from 'astronomy-engine'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outPath = join(root, 'src', 'catalog', 'astronomy-events.json')
const showersPath = join(root, 'src', 'catalog', 'meteor-showers.json')

const HORIZON_DAYS = 548
const METEOR_ZHR_MIN = 20

/** @typedef {{ id: string, kind: string, title: string, at: string, detail?: string }} CatalogEvent */

function isoUtc(d) {
  return d.toISOString()
}

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function inHorizon(iso, startMs, endMs) {
  const t = Date.parse(iso)
  return Number.isFinite(t) && t >= startMs && t <= endMs
}

function addEvent(list, event, startMs, endMs) {
  if (!inHorizon(event.at, startMs, endMs)) return
  list.push(event)
}

function solarTitle(kind) {
  if (kind === EclipseKind.Total) return 'Total solar eclipse'
  if (kind === EclipseKind.Annular) return 'Annular solar eclipse'
  return 'Partial solar eclipse'
}

function lunarTitle(kind) {
  if (kind === EclipseKind.Total) return 'Total lunar eclipse'
  if (kind === EclipseKind.Partial) return 'Partial lunar eclipse'
  return 'Penumbral lunar eclipse'
}

function collectSeasons(start, endMs) {
  /** @type {CatalogEvent[]} */
  const out = []
  const startMs = start.getTime()
  const y0 = start.getUTCFullYear()
  const y1 = new Date(endMs).getUTCFullYear()
  for (let year = y0; year <= y1; year++) {
    const s = Seasons(year)
    const specs = [
      { at: s.mar_equinox, title: 'March equinox', id: `mar-equinox-${year}` },
      { at: s.jun_solstice, title: 'June solstice', id: `jun-solstice-${year}` },
      { at: s.sep_equinox, title: 'September equinox', id: `sep-equinox-${year}` },
      { at: s.dec_solstice, title: 'December solstice', id: `dec-solstice-${year}` },
    ]
    for (const spec of specs) {
      addEvent(
        out,
        {
          id: spec.id,
          kind: 'season',
          title: spec.title,
          at: isoUtc(spec.at.date),
        },
        startMs,
        endMs,
      )
    }
  }
  return out
}

function collectEclipses(start, endMs) {
  /** @type {CatalogEvent[]} */
  const out = []
  const startMs = start.getTime()
  let lunar = SearchLunarEclipse(start)
  while (lunar?.peak) {
    const at = isoUtc(lunar.peak.date)
    if (Date.parse(at) > endMs) break
    if (lunar.kind !== EclipseKind.Penumbral) {
      const detail =
        lunar.kind === EclipseKind.Total
          ? 'Totality'
          : lunar.kind === EclipseKind.Partial
            ? 'Partial'
            : 'Penumbral'
      addEvent(
        out,
        {
          id: `lunar-eclipse-${at.slice(0, 10)}`,
          kind: 'lunarEclipse',
          title: lunarTitle(lunar.kind),
          at,
          detail,
        },
        startMs,
        endMs,
      )
    }
    lunar = NextLunarEclipse(lunar.peak)
  }

  let solar = SearchGlobalSolarEclipse(start)
  while (solar?.peak) {
    const at = isoUtc(solar.peak.date)
    if (Date.parse(at) > endMs) break
    let detail = solar.kind === EclipseKind.Partial ? 'Partial (global)' : solar.kind
    if (
      (solar.kind === EclipseKind.Total || solar.kind === EclipseKind.Annular) &&
      typeof solar.latitude === 'number' &&
      typeof solar.longitude === 'number'
    ) {
      detail = `Path peak ${solar.latitude.toFixed(0)}°, ${solar.longitude.toFixed(0)}°`
    }
    addEvent(
      out,
      {
        id: `solar-eclipse-${at.slice(0, 10)}`,
        kind: 'solarEclipse',
        title: solarTitle(solar.kind),
        at,
        detail,
      },
      startMs,
      endMs,
    )
    solar = NextGlobalSolarEclipse(solar.peak)
  }
  return out
}

const OPPOSITION_BODIES = [
  { body: Body.Mars, label: 'Mars opposition' },
  { body: Body.Jupiter, label: 'Jupiter opposition' },
  { body: Body.Saturn, label: 'Saturn opposition' },
  { body: Body.Uranus, label: 'Uranus opposition' },
  { body: Body.Neptune, label: 'Neptune opposition' },
  { body: Body.Pluto, label: 'Pluto opposition' },
]

function collectOppositions(start, endMs) {
  /** @type {CatalogEvent[]} */
  const out = []
  const startMs = start.getTime()
  for (const { body, label } of OPPOSITION_BODIES) {
    let cursor = start
    for (;;) {
      const t = SearchRelativeLongitude(body, 180, cursor)
      const at = isoUtc(t.date)
      const ms = Date.parse(at)
      if (ms > endMs) break
      addEvent(
        out,
        {
          id: `${slug(label)}-${at.slice(0, 10)}`,
          kind: 'opposition',
          title: label,
          at,
          detail: 'Best visibility overnight',
        },
        startMs,
        endMs,
      )
      cursor = new Date(ms + 86_400_000 * 120)
    }
  }
  return out
}

function peakUtcForYear(month, day, year) {
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
}

function collectMeteorPeaks(start, endMs) {
  /** @type {CatalogEvent[]} */
  const out = []
  const startMs = start.getTime()
  const showers = JSON.parse(readFileSync(showersPath, 'utf8'))
  const y0 = start.getUTCFullYear()
  const y1 = new Date(endMs).getUTCFullYear()

  for (const s of showers) {
    if (Number(s.zhr) < METEOR_ZHR_MIN) continue
    for (let year = y0; year <= y1; year++) {
      const peakDate = peakUtcForYear(Number(s.peakMonth), Number(s.peakDay), year)
      if (!peakDate) continue
      const at = isoUtc(peakDate)
      addEvent(
        out,
        {
          id: `meteor-${s.id}-${year}`,
          kind: 'meteorShower',
          title: `${s.name} peak`,
          at,
          detail: `ZHR ~${s.zhr}`,
        },
        startMs,
        endMs,
      )
    }
  }
  return out
}

function dedupeAndSort(events) {
  const seen = new Set()
  const out = []
  for (const e of events) {
    const key = `${e.kind}:${e.at}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(e)
  }
  out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return out
}

function main() {
  const fetchedAt = new Date().toISOString()
  const start = new Date()
  start.setUTCHours(0, 0, 0, 0)
  const endMs = start.getTime() + HORIZON_DAYS * 86_400_000

  const events = dedupeAndSort([
    ...collectSeasons(start, endMs),
    ...collectEclipses(start, endMs),
    ...collectOppositions(start, endMs),
    ...collectMeteorPeaks(start, endMs),
  ])

  const payload = {
    fetchedAt,
    horizonDays: HORIZON_DAYS,
    events,
  }

  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n')
  console.log(`fetch-astronomy-events: wrote ${events.length} event(s) to ${outPath}`)
}

void main()