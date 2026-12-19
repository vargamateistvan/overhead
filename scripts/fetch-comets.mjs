import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'catalog')
const outPath = join(outDir, 'comets.json')

const MPC_URL = 'https://minorplanetcenter.net/iau/Elements/Comets.json'

/** @typedef {{ id: string, name: string, magnitude: number, T: string, q: number, e: number, i: number, om: number, w: number }} CometOut */

function parseMpcComet(row) {
  if (!row || typeof row !== 'object') return null
  const name = row.Name || row.Designation || row.id
  const mag = Number(row.M1 ?? row.M2 ?? row.magnitude)
  const T = row.Tp || row.PerihT
  const q = Number(row.q)
  const e = Number(row.e)
  const i = Number(row.i)
  const om = Number(row.Om || row.Node)
  const w = Number(row.w)
  if (!name || !T || !Number.isFinite(q) || !Number.isFinite(e)) return null
  if (Number.isFinite(mag) && mag > 8) return null
  const id = String(name).replace(/[^\w-]+/g, '-').toLowerCase().slice(0, 48)
  return {
    id,
    name: String(name).trim(),
    magnitude: Number.isFinite(mag) ? mag : 99,
    T: new Date(T).toISOString(),
    q,
    e,
    i: Number.isFinite(i) ? i : 0,
    om: Number.isFinite(om) ? om : 0,
    w: Number.isFinite(w) ? w : 0,
  }
}

async function main() {
  let comets = []
  try {
    const res = await fetch(MPC_URL, { headers: { Accept: 'application/json' } })
    if (res.ok) {
      const data = await res.json()
      const rows = Array.isArray(data) ? data : data?.comets || data?.data || []
      for (const row of rows) {
        const parsed = parseMpcComet(row)
        if (parsed && parsed.magnitude <= 8) comets.push(parsed)
      }
    }
  } catch (err) {
    console.warn('fetch-comets: MPC fetch failed', err)
  }
  comets = comets.slice(0, 24)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(
    outPath,
    JSON.stringify({ fetchedAt: new Date().toISOString(), comets }, null, 2) + '\n',
  )
  console.log(`fetch-comets: wrote ${comets.length} comet(s) to ${outPath}`)
}

void main()