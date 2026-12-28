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

const ZODIAC = new Set([
  'Ari',
  'Tau',
  'Gem',
  'Cnc',
  'Leo',
  'Vir',
  'Lib',
  'Sco',
  'Sgr',
  'Cap',
  'Aqr',
  'Psc',
])

/** Extra context for the inspector (keyed by IAU abbreviation). */
const NOTABLE_DESCRIPTIONS = {
  And: 'Home to the Andromeda Galaxy (M31), the nearest large spiral galaxy to the Milky Way.',
  Ori: 'Orion the Hunter, with Betelgeuse, Rigel, and the Orion Nebula (M42).',
  UMa: 'The Great Bear; the Big Dipper asterism points toward Polaris.',
  UMi: 'The Little Bear; Polaris marks the north celestial pole.',
  Cas: 'Queen Cassiopeia forms a bright W shape in northern autumn and winter skies.',
  Cen: 'Centaurus holds Alpha Centauri and the Southern Cross pointer stars.',
  Cru: 'The Southern Cross is a iconic southern asterism for navigation.',
  Cyg: 'The Swan flies along the Milky Way; Deneb marks the Summer Triangle.',
  Lyr: 'Lyra contains Vega, one of the brightest stars and a Summer Triangle vertex.',
  Aql: 'Aquila the Eagle, with Altair completing the Summer Triangle.',
  Sgr: 'Sagittarius points toward the galactic center and rich Milky Way star fields.',
  Sco: 'Scorpius with red Antares lies near the Milky Way center.',
  Leo: 'Leo the Lion hosts the bright star Regulus.',
  Vir: 'Virgo contains Spica and galaxy cluster fields toward the local supercluster.',
  Gem: 'Gemini the Twins includes bright Castor and Pollux.',
  Tau: 'Taurus holds Aldebaran and the Pleiades (M45) star cluster.',
  Per: 'Perseus lies along the Milky Way; hosts the Double Cluster and Algol.',
  Aur: 'Auriga the Charioteer caps northern winter skies with bright Capella.',
  CMa: 'Canis Major includes Sirius, the brightest night-time star.',
  CMi: 'Canis Minor is dominated by Procyon near winter’s bright star triangle.',
  Boo: 'Boötes contains Arcturus, a golden giant and spring sky landmark.',
  Her: 'Hercules spans summer evenings; M13 is a famous globular cluster.',
  Peg: 'Pegasus rises in autumn; the Great Square anchors the winged horse.',
  Psc: 'Pisces is a faint zodiac band constellation of the autumn sky.',
  Aqr: 'Aquarius is a zodiac constellation along the ecliptic in autumn.',
  Cap: 'Capricornus is a compact zodiac constellation in the southern autumn ecliptic.',
  Lib: 'Libra is a zodiac constellation near Scorpius and Virgo.',
  Cnc: 'Cancer is a dim zodiac constellation between Gemini and Leo.',
  Eri: 'Eridanus the River winds far south; Achernar marks its end.',
  Dor: 'Dorado contains the Large Magellanic Cloud in southern skies.',
  Men: 'Mensa includes part of the Large Magellanic Cloud near the south celestial pole.',
  Vel: 'Vela was split from the old ship Argo; rich in bright stars and remnants.',
  Car: 'Carina is part of the former Argo Navis with Canopus, the second-brightest night star.',
  Pup: 'Puppis is the stern of the mythic ship Argo Navis along the Milky Way.',
  Pyx: 'Pyxis the Compass is a small southern constellation near Vela and Antlia.',
  Hya: 'Hydra is the longest constellation, stretching below Leo and Virgo.',
  Oph: 'Ophiuchus stands on the ecliptic between Scorpius and Sagittarius.',
  Ser: 'Serpens is split into head (Caput) and tail (Cauda) around Ophiuchus.',
  CrA: 'Corona Australis is a faint southern arc near Sagittarius.',
  CrB: 'Corona Borealis is a tight northern arc between Boötes and Hercules.',
  Dra: 'Draco encircles the north celestial pole between the Big and Little Dippers.',
  Lyn: 'Lynx is a faint zigzag between Ursa Major and Gemini.',
}

const NOTABLE_OBJECTS = {
  And: 'M31, M110, Mirach',
  Ori: 'M42, M43, Betelgeuse, Rigel',
  UMa: 'Big Dipper, M81, M82',
  Cas: 'Cassiopeia A supernova remnant, M52',
  Cen: 'Alpha Centauri, Omega Centauri (globular)',
  Cru: 'Acrux, Becrux (Southern Cross)',
  Lyr: 'Vega, M57 Ring Nebula',
  Sgr: 'Lagoon Nebula (M8), Trifid (M20), galactic center',
  Sco: 'Antares, M4 globular cluster',
  Tau: 'Pleiades (M45), Hyades, Aldebaran',
  Per: 'Double Cluster, Algol',
  Her: 'M13 Great Globular Cluster',
  CMa: 'Sirius',
  Boo: 'Arcturus',
  Car: 'Canopus, Eta Carinae nebula region',
  Eri: 'Achernar',
}

function constellationHemisphere(dec) {
  if (dec >= 25) return 'Northern'
  if (dec <= -25) return 'Southern'
  return 'Equatorial'
}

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
    if (meta?.c) record.constellation = String(meta.c)
    if (meta?.bayer) record.bayer = String(meta.bayer)
    if (meta?.hd) record.hd = String(meta.hd).replace(/\u2009/g, ' ')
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

function buildConstellationInfo(constGeo) {
  /** @type {Record<string, unknown>} */
  const out = {}
  for (const f of constGeo.features ?? []) {
    const id = String(f.id ?? f.properties?.desig ?? '')
    if (!id) continue
    const p = f.properties ?? {}
    const name = String(p.name ?? p.en ?? id)
    const coords = f.geometry?.coordinates
    const dec = Array.isArray(coords) ? Number(coords[1]) : 0
    const hemisphere = constellationHemisphere(Number.isFinite(dec) ? dec : 0)
    const zodiac = ZODIAC.has(id)
    const description =
      NOTABLE_DESCRIPTIONS[id] ??
      (zodiac
        ? `${name} is a zodiac constellation in the ${hemisphere.toLowerCase()} sky.`
        : `${name} is a ${hemisphere.toLowerCase()} constellation in the IAU sky map.`)
  /** @type {Record<string, string | boolean>} */
    const entry = {
      genitive: String(p.gen ?? name),
      abbrev: String(p.desig ?? id),
      hemisphere,
      description,
    }
    if (zodiac) entry.zodiac = true
    const notable = NOTABLE_OBJECTS[id]
    if (notable) entry.notable = notable
    out[id] = entry
  }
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
  const constInfo = buildConstellationInfo(constGeo)

  mkdirSync(catalogDir, { recursive: true })
  writeFileSync(join(catalogDir, 'stars.json'), JSON.stringify(stars, null, 2) + '\n')
  writeFileSync(join(catalogDir, 'constellation-lines.json'), JSON.stringify(lines, null, 2) + '\n')
  writeFileSync(join(catalogDir, 'constellation-labels.json'), JSON.stringify(labels, null, 2) + '\n')
  writeFileSync(join(catalogDir, 'constellation-info.json'), JSON.stringify(constInfo, null, 2) + '\n')

  console.log(
    `fetch-celestial: wrote ${stars.length} star(s), ${lines.length} constellation segment(s), ${labels.length} constellation label(s), ${Object.keys(constInfo).length} constellation info record(s) to src/catalog/`,
  )
}

void main().catch((err) => {
  console.error('fetch-celestial failed:', err)
  process.exit(1)
})