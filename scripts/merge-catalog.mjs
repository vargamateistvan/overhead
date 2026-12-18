import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalogDir = join(root, 'public', 'catalog')

function readJson(name) {
  return JSON.parse(readFileSync(join(catalogDir, name), 'utf8'))
}

const stations = readJson('stations.json')
const visual = readJson('visual.json')
const byNorad = new Map()
for (const rec of [...stations, ...visual]) {
  byNorad.set(rec.NORAD_CAT_ID ?? rec.norad_cat_id, rec)
}

const merged = {
  fetchedAt: new Date().toISOString(),
  records: [...byNorad.values()],
}

mkdirSync(catalogDir, { recursive: true })
writeFileSync(join(catalogDir, 'omm.json'), JSON.stringify(merged))
console.log(`Wrote ${merged.records.length} OMM records to public/catalog/omm.json`)