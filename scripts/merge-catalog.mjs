import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalogDir = join(root, 'public', 'catalog')

function readJson(name) {
  const raw = readFileSync(join(catalogDir, name), 'utf8')
  const data = JSON.parse(raw)
  if (!Array.isArray(data) || data.length === 0) {
    console.error(`catalog merge: ${name} is empty or not an array`)
    process.exit(1)
  }
  return data
}

const stations = readJson('stations.json')
const visual = readJson('visual.json')
const byNorad = new Map()
for (const rec of [...stations, ...visual]) {
  byNorad.set(rec.NORAD_CAT_ID ?? rec.norad_cat_id, rec)
}

const records = [...byNorad.values()]
if (records.length === 0) {
  console.error('catalog merge: no records after merge')
  process.exit(1)
}

const fetchedAt = new Date().toISOString()
if (!Number.isFinite(Date.parse(fetchedAt))) {
  console.error('catalog merge: invalid fetchedAt')
  process.exit(1)
}

const merged = {
  fetchedAt,
  records,
}

mkdirSync(catalogDir, { recursive: true })
writeFileSync(join(catalogDir, 'omm.json'), JSON.stringify(merged))
console.log(`Wrote ${merged.records.length} OMM records to public/catalog/omm.json`)