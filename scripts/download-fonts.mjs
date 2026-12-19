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
  'sora-latin.woff2': 'https://fonts.googleapis.com/css2?family=Sora:wght@400..700&display=swap',
  'outfit-latin.woff2': 'https://fonts.googleapis.com/css2?family=Outfit:wght@400..600&display=swap',
  'ibm-plex-mono-latin.woff2':
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap',
  'jetbrains-mono-latin.woff2':
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap',
}

function pickLatinWoff2(css) {
  const blocks = css.split('@font-face')
  for (const block of blocks) {
    if (!block.includes('.woff2')) continue
    if (block.includes('U+0000-00FF') || block.includes('/* latin */')) {
      const m = block.match(/url\((https:\/\/[^)]+\.woff2)\)/)
      if (m) return m[1]
    }
  }
  const m = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/)
  return m?.[1] ?? null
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