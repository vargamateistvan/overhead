import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalogDir = join(root, 'public', 'catalog')

/** NorAD elements merged into omm.json; entries in `labeled` also get dome name tags. */
const CATALOG_SOURCES = [
  { file: 'stations.json', labeled: true, required: true },
  { file: 'visual.json', labeled: true, required: true },
  { file: 'starlink.json', labeled: false, required: false },
  { file: 'oneweb.json', labeled: false, required: false },
  { file: 'weather.json', labeled: false, required: false },
  { file: 'gps-ops.json', labeled: false, required: false },
  { file: 'galileo.json', labeled: false, required: false },
  { file: 'science.json', labeled: false, required: false },
  { file: 'resource.json', labeled: false, required: false },
  { file: 'last-30-days.json', labeled: false, required: false },
]

function readJson(name, required) {
  const path = join(catalogDir, name)
  if (!existsSync(path)) {
    if (required) {
      console.error(`catalog merge: missing required ${name}`)
      process.exit(1)
    }
    console.warn(`catalog merge: skipping optional ${name} (not present)`)
    return null
  }
  const raw = readFileSync(path, 'utf8')
  const data = JSON.parse(raw)
  if (!Array.isArray(data) || data.length === 0) {
    if (required) {
      console.error(`catalog merge: ${name} is empty or not an array`)
      process.exit(1)
    }
    console.warn(`catalog merge: skipping empty ${name}`)
    return null
  }
  return data
}

const byNorad = new Map()
const labeledNorads = new Set()

for (const src of CATALOG_SOURCES) {
  const records = readJson(src.file, src.required)
  if (!records) continue
  const catalogGroup = src.file.replace(/\.json$/i, '')
  for (const rec of records) {
    const norad = rec.NORAD_CAT_ID ?? rec.norad_cat_id
    byNorad.set(norad, { ...rec, CATALOG_GROUP: catalogGroup })
    if (src.labeled) labeledNorads.add(norad)
  }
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
  labeledNorads: [...labeledNorads].map(Number).filter(Number.isFinite),
  records,
}

mkdirSync(catalogDir, { recursive: true })
writeFileSync(join(catalogDir, 'omm.json'), JSON.stringify(merged))
console.log(
  `Wrote ${merged.records.length} OMM records (${merged.labeledNorads.length} labeled) to public/catalog/omm.json`,
)