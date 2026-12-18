import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalogDir = join(root, 'public', 'catalog')

const GROUPS = [
  { name: 'stations', required: true },
  { name: 'visual', required: true },
  { name: 'starlink', required: false },
  { name: 'oneweb', required: false },
  { name: 'weather', required: false },
  { name: 'gps-ops', required: false },
  { name: 'galileo', required: false },
  { name: 'science', required: false },
  { name: 'resource', required: false },
  { name: 'last-30-days', required: false },
]

mkdirSync(catalogDir, { recursive: true })

async function fetchGroup(group, attempt = 1) {
  const url = `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=json`
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'overhead-catalog/1.0 (+https://github.com)' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    if (attempt >= 4) throw err
    const waitMs = 2000 * attempt
    console.warn(`${group} fetch failed (attempt ${attempt}), retry in ${waitMs}ms…`)
    await new Promise((r) => setTimeout(r, waitMs))
    return fetchGroup(group, attempt + 1)
  }
}

let failedRequired = false
for (const { name: group, required } of GROUPS) {
  const out = join(catalogDir, `${group}.json`)
  let data
  try {
    data = await fetchGroup(group)
  } catch (err) {
    if (required) {
      console.error(`Failed required group ${group}:`, err)
      failedRequired = true
    } else {
      console.warn(`Skipping optional group ${group}:`, err)
    }
    continue
  }
  if (!Array.isArray(data) || data.length === 0) {
    if (required) {
      console.error(`Empty catalog for ${group}`)
      failedRequired = true
    } else {
      console.warn(`Skipping empty optional group ${group}`)
    }
    continue
  }
  writeFileSync(out, JSON.stringify(data))
  console.log(`${group}: ${data.length} records`)
}
if (failedRequired) process.exit(1)