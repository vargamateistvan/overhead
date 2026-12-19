import { mkdirSync, createWriteStream } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipeline } from 'node:stream/promises'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const assetDir = join(root, 'src', 'assets')
mkdirSync(assetDir, { recursive: true })

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36'

/** @type {Record<string, string>} */
const CSS_REQUESTS = {
  'space-grotesk-latin.woff2':
    'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500..700&display=swap',
  'plus-jakarta-sans-latin.woff2':
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..600&display=swap',
  'jetbrains-mono-latin.woff2':
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400..600&display=swap',
}

/** Google Fonts CSS puts the subset comment immediately before each @font-face. */
function pickLatinWoff2(css) {
  const re = /\/\*\s*([^*]+)\*\/\s*@font-face\s*\{([^}]+)\}/g
  let match
  while ((match = re.exec(css))) {
    const label = match[1].trim()
    if (label !== 'latin') continue
    const url = match[2].match(/url\((https:\/\/[^)]+)\)\s*format\(\s*['"]woff2['"]\s*\)/)
    if (url) return url[1]
  }
  return null
}

async function downloadFamily(cssUrl, outName) {
  const cssRes = await fetch(cssUrl, { headers: { 'User-Agent': UA } })
  if (!cssRes.ok) throw new Error(`css ${cssRes.status}`)
  const css = await cssRes.text()
  const woff2 = pickLatinWoff2(css)
  if (!woff2) throw new Error('latin woff2 not found')
  const fontRes = await fetch(woff2)
  if (!fontRes.ok) throw new Error(`font ${fontRes.status}`)
  const outPath = join(assetDir, outName)
  await pipeline(fontRes.body, createWriteStream(outPath))
  console.log('wrote', outPath)
}

for (const [name, cssUrl] of Object.entries(CSS_REQUESTS)) {
  try {
    await downloadFamily(cssUrl, name)
  } catch (err) {
    console.error(`failed ${name}:`, err)
    process.exitCode = 1
  }
}