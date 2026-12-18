export const MS_PER_MINUTE = 60_000
export const MS_PER_HOUR = 60 * MS_PER_MINUTE
export const MS_PER_DAY = 24 * MS_PER_HOUR

/** Default scrub window: 12 h behind “now”, 48 h ahead (set when entering pause). */
export function defaultScrubWindow(nowMs = Date.now()): { startMs: number; endMs: number } {
  return {
    startMs: nowMs - 12 * MS_PER_HOUR,
    endMs: nowMs + 48 * MS_PER_HOUR,
  }
}

export function clampTimeMs(ms: number, startMs: number, endMs: number): number {
  return Math.min(endMs, Math.max(startMs, ms))
}

/** `datetime-local` value in local timezone (no seconds). */
export function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromDatetimeLocalValue(raw: string): Date | null {
  if (!raw) return null
  const t = Date.parse(raw)
  if (!Number.isFinite(t)) return null
  return new Date(t)
}

export function formatSimTimeLabel(d: Date): string {
  const date = d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return `${date} · ${time}`
}

export function formatOffsetFromNow(simMs: number, nowMs: number): string {
  const deltaMin = Math.round((simMs - nowMs) / MS_PER_MINUTE)
  if (deltaMin === 0) return 'now'
  const sign = deltaMin > 0 ? '+' : '−'
  const abs = Math.abs(deltaMin)
  if (abs < 60) return `${sign}${abs}m`
  const h = Math.floor(abs / 60)
  const m = abs % 60
  return m === 0 ? `${sign}${h}h` : `${sign}${h}h ${m}m`
}