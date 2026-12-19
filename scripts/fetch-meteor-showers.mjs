/**
 * Major meteor showers from evoluteur/meteor-shower-calendar (IMO calendar).
 * https://github.com/evoluteur/meteor-shower-calendar
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SearchSunLongitude } from 'astronomy-engine'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outPath = join(root, 'src', 'catalog', 'meteor-showers.json')

const SHOWERS_URL =
  'https://raw.githubusercontent.com/evoluteur/meteor-shower-calendar/master/js/showers.js'

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function peakCalendarDate(solarLon) {
  const start = new Date(Date.UTC(2026, 0, 1))
  const t = SearchSunLongitude(solarLon, start, 370)
  if (!t) return { month: 1, day: 1 }
  const d = t.date
  return { month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

async function loadShowers() {
  const res = await fetch(SHOWERS_URL, {
    headers: { 'User-Agent': 'overhead-catalog/1.0 (+https://github.com)' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const text = await res.text()
  const m = text.match(/const SHOWERS = (\[[\s\S]*?\n\]);/)
  if (!m) throw new Error('Could not parse SHOWERS array from showers.js')
  return /** @type {Record<string, unknown>[]} */ (new Function(`return ${m[1]}`)())
}

async function main() {
  const raw = await loadShowers()
  /** @type {Record<string, unknown>[]} */
  const out = []

  for (const s of raw) {
    const name = String(s.name ?? '')
    const from = s.from
    const to = s.to
    const sl = Number(s.sl)
    const zhr = Number(s.zhr)
    const ra = Number(s.ra)
    const dec = Number(s.dec)
    if (!name || !Array.isArray(from) || !Array.isArray(to) || from.length < 2 || to.length < 2) {
      continue
    }
    if (![sl, zhr, ra, dec].every(Number.isFinite)) continue
    const peak = peakCalendarDate(sl)
    out.push({
      id: s.id ? String(s.id) : slug(name),
      name,
      radiantRa: ra,
      radiantDec: dec,
      startMonth: from[0],
      startDay: from[1],
      endMonth: to[0],
      endDay: to[1],
      peakMonth: peak.month,
      peakDay: peak.day,
      zhr: Math.round(zhr),
    })
  }

  out.sort((a, b) => {
    const am = a.startMonth * 32 + a.startDay
    const bm = b.startMonth * 32 + b.startDay
    return am - bm
  })

  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n')
  console.log(`fetch-meteor-showers: wrote ${out.length} shower(s) to ${outPath}`)
}

void main().catch((err) => {
  console.error('fetch-meteor-showers failed:', err)
  process.exit(1)
})