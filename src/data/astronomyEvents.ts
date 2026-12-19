import catalog from '../catalog/astronomy-events.json'

export type AstronomyEventKind =
  | 'season'
  | 'lunarEclipse'
  | 'solarEclipse'
  | 'opposition'
  | 'meteorShower'
  | 'issPass'

export type IssPassPreview = {
  peakTimeMs: number
  peakElDeg: number
}

export const ISS_PASS_EVENT_ID = 'live-iss-pass'

export type AstronomyEvent = {
  id: string
  kind: AstronomyEventKind
  title: string
  /** ISO-8601 UTC. */
  at: string
  detail?: string
}

type AstronomyEventsCatalog = {
  fetchedAt: string
  horizonDays: number
  events: AstronomyEvent[]
}

const EVENT_PRIORITY: Record<AstronomyEventKind, number> = {
  solarEclipse: 0,
  lunarEclipse: 1,
  meteorShower: 2,
  issPass: 3,
  opposition: 4,
  season: 5,
}

const data = catalog as AstronomyEventsCatalog

export function astronomyEventsCatalog(): AstronomyEventsCatalog {
  return data
}

export function astronomyEventFromIssPass(pass: IssPassPreview): AstronomyEvent {
  return {
    id: ISS_PASS_EVENT_ID,
    kind: 'issPass',
    title: 'ISS pass',
    at: new Date(pass.peakTimeMs).toISOString(),
    detail: `Max ${Math.round(pass.peakElDeg)}°`,
  }
}

function catalogEventsInHorizon(nowMs: number): AstronomyEvent[] {
  const horizonEnd = nowMs + (data.horizonDays ?? 548) * 86_400_000
  return data.events.filter((e) => {
    const t = Date.parse(e.at)
    return Number.isFinite(t) && t >= nowMs - 12 * 3_600_000 && t <= horizonEnd
  })
}

function sortSkyEvents(events: AstronomyEvent[]): AstronomyEvent[] {
  return [...events].sort((a, b) => {
    const dt = Date.parse(a.at) - Date.parse(b.at)
    if (dt !== 0) return dt
    return EVENT_PRIORITY[a.kind] - EVENT_PRIORITY[b.kind]
  })
}

export function upcomingAstronomyEvents(
  nowMs = Date.now(),
  limit = 6,
  issPass?: IssPassPreview | null,
): AstronomyEvent[] {
  const merged = catalogEventsInHorizon(nowMs)
  if (
    issPass &&
    Number.isFinite(issPass.peakTimeMs) &&
    issPass.peakTimeMs >= nowMs - 12 * 3_600_000
  ) {
    merged.push(astronomyEventFromIssPass(issPass))
  }
  return sortSkyEvents(merged).slice(0, limit)
}

export function formatAstronomyEventWhen(iso: string, nowMs = Date.now()): string {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return '—'
  const d = new Date(t)
  const dayMs = 86_400_000
  const deltaDays = Math.round((t - nowMs) / dayMs)
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  if (deltaDays === 0) return `Today ${time}`
  if (deltaDays === 1) return `Tomorrow ${time}`
  if (deltaDays > 1 && deltaDays < 8) return `In ${deltaDays}d · ${date}`
  return `${date} ${time}`
}

export function eventKindAccent(kind: AstronomyEventKind): string {
  switch (kind) {
    case 'solarEclipse':
    case 'lunarEclipse':
      return 'text-dark-tertiary'
    case 'meteorShower':
    case 'issPass':
      return 'text-dark-primary'
    case 'opposition':
      return 'text-dark-secondary'
    default:
      return 'text-dark-on-surface'
  }
}