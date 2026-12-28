import type { SkyTarget } from '../types'

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Score: higher = better match. Zero = no match. */
function matchScore(target: SkyTarget, query: string): number {
  if (!query) return 0
  const label = target.label.toLowerCase()
  const id = target.id.toLowerCase()
  const note = target.note?.toLowerCase() ?? ''
  const subtitle = target.subtitle?.toLowerCase() ?? ''

  if (label === query) return 100
  if (label.startsWith(query)) return 80
  if (label.includes(query)) return 60
  if (id.includes(query.replace(/\s+/g, '-'))) return 50
  if (note.includes(query)) return 40
  if (subtitle.includes(query)) return 35
  if (target.kind === query || target.kind.startsWith(query)) return 30
  return 0
}

const KIND_ORDER: Record<SkyTarget['kind'], number> = {
  planet: 0,
  moon: 1,
  sun: 2,
  star: 3,
  constellation: 4,
  satellite: 5,
  comet: 6,
  meteor: 7,
  aircraft: 8,
}

export function searchSkyTargets(
  targets: SkyTarget[],
  rawQuery: string,
  limit = 20,
): SkyTarget[] {
  const query = normalizeQuery(rawQuery)
  if (!query) return []

  const scored: { target: SkyTarget; score: number }[] = []
  for (const target of targets) {
    const score = matchScore(target, query)
    if (score > 0) scored.push({ target, score })
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const ka = KIND_ORDER[a.target.kind] ?? 9
    const kb = KIND_ORDER[b.target.kind] ?? 9
    if (ka !== kb) return ka - kb
    return a.target.label.localeCompare(b.target.label)
  })

  const seen = new Set<string>()
  const out: SkyTarget[] = []
  for (const { target } of scored) {
    if (seen.has(target.id)) continue
    seen.add(target.id)
    out.push(target)
    if (out.length >= limit) break
  }
  return out
}