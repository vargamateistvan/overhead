/**
 * Bright stars and western constellation stick figures from d3-celestial (ofrohn).
 * https://github.com/ofrohn/d3-celestial
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalogDir = join(root, 'src', 'catalog')

const BASE = 'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data'
const MAG_LIMIT = 3

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'overhead-catalog/1.0 (+https://github.com)' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.json()
}

function starId(hip, names) {
  const meta = names[String(hip)]
  if (meta?.name) return slug(meta.name)
  if (meta?.bayer && meta?.c) return slug(`${meta.bayer}-${meta.c}`)
  if (meta?.desig && meta?.c) return slug(`${meta.desig}-${meta.c}`)
  return `hip-${hip}`
}

function buildStars(starsGeo, names) {
  const used = new Set()
  /** @type {{ id: string, hip: number, ra: number, dec: number, mag: number, name?: string }[]} */
  const out = []
  const features = starsGeo.features ?? []
  for (const f of features) {
    const mag = Number(f.properties?.mag)
    if (!Number.isFinite(mag) || mag > MAG_LIMIT) continue
    const hip = Number(f.id)
    const coords = f.geometry?.coordinates
    if (!Number.isFinite(hip) || !Array.isArray(coords) || coords.length < 2) continue
    const ra = coords[0] / 15
    const dec = coords[1]
    let id = starId(hip, names)
    if (used.has(id)) id = `${id}-${hip}`
    used.add(id)
    const meta = names[String(hip)]
    const record = { id, hip, ra: round(ra, 4), dec: round(dec, 4), mag: round(mag, 2) }
    const label = meta?.name || meta?.bayer || meta?.desig
    if (label) record.name = String(label).trim()
    out.push(record)
  }
  out.sort((a, b) => a.mag - b.mag || a.hip - b.hip)
  return out
}

function buildConstellationLabels(constGeo) {
  /** @type {{ id: string, name: string, ra: number, dec: number }[]} */
  const out = []
  for (const f of constGeo.features ?? []) {
    const id = String(f.id ?? f.properties?.desig ?? '')
    const name = String(f.properties?.name ?? f.properties?.en ?? id)
    const coords = f.geometry?.coordinates
    if (!id || !Array.isArray(coords) || coords.length < 2) continue
    let ra = Number(coords[0])
    const dec = Number(coords[1])
    if (!Number.isFinite(ra) || !Number.isFinite(dec)) continue
    if (Math.abs(ra) > 24) ra = ra / 15
    while (ra < 0) ra += 24
    while (ra >= 24) ra -= 24
    out.push({
      id,
      name,
      ra: round(ra, 4),
      dec: round(dec, 4),
    })
  }
  out.sort((a, b) => a.name.localeCompare(b.name))
  return out
}

function buildConstellationLines(linesGeo) {
  /** @type {[number, number][][]} */
  const polylines = []
  for (const f of linesGeo.features ?? []) {
    const geom = f.geometry
    if (!geom || geom.type !== 'MultiLineString' || !Array.isArray(geom.coordinates)) continue
    for (const line of geom.coordinates) {
      if (!Array.isArray(line) || line.length < 2) continue
      const chain = []
      for (const pt of line) {
        if (!Array.isArray(pt) || pt.length < 2) continue
        chain.push([round(pt[0] / 15, 4), round(pt[1], 4)])
      }
      if (chain.length >= 2) polylines.push(chain)
    }
  }
  return polylines
}

function round(n, digits) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

async function main() {
  const [starsGeo, names, linesGeo, constGeo] = await Promise.all([
    fetchJson(`${BASE}/stars.6.json`),
    fetchJson(`${BASE}/starnames.json`),
    fetchJson(`${BASE}/constellations.lines.json`),
    fetchJson(`${BASE}/constellations.json`),
  ])

  const stars = buildStars(starsGeo, names)
  const lines = buildConstellationLines(linesGeo)
  const labels = buildConstellationLabels(constGeo)

  mkdirSync(catalogDir, { recursive: true })
  writeFileSync(join(catalogDir, 'stars.json'), JSON.stringify(stars, null, 2) + '\n')
  writeFileSync(join(catalogDir, 'constellation-lines.json'), JSON.stringify(lines, null, 2) + '\n')
  writeFileSync(join(catalogDir, 'constellation-labels.json'), JSON.stringify(labels, null, 2) + '\n')

  console.log(
    `fetch-celestial: wrote ${stars.length} star(s), ${lines.length} constellation segment(s), ${labels.length} constellation label(s) to src/catalog/`,
  )
}

void main().catch((err) => {
  console.error('fetch-celestial failed:', err)
  process.exit(1)
})