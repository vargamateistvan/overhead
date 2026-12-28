/** Right ascension in hours → `Hh Mm Ss`. */
export function formatRaHours(ra: number): string {
  const norm = ((ra % 24) + 24) % 24
  const h = Math.floor(norm)
  const mFull = (norm - h) * 60
  const m = Math.floor(mFull)
  const s = Math.round((mFull - m) * 60)
  if (s === 60) return formatRaHours(ra + 1 / 3600)
  return `${h}h ${m}m ${s}s`
}

/** Declination in degrees → signed `D° M'`. */
export function formatDecDeg(dec: number): string {
  const sign = dec >= 0 ? '+' : '−'
  const abs = Math.abs(dec)
  const d = Math.floor(abs)
  const m = Math.round((abs - d) * 60)
  if (m === 60) return formatDecDeg(dec >= 0 ? dec + 1 / 60 : dec - 1 / 60)
  return `${sign}${d}° ${m}'`
}

/** Orbital period from mean motion (revolutions per day). */
export function orbitalPeriodMinutes(meanMotionRevPerDay: number): number | null {
  if (!Number.isFinite(meanMotionRevPerDay) || meanMotionRevPerDay <= 0) return null
  return (24 * 60) / meanMotionRevPerDay
}

export function formatPeriod(minutes: number): string {
  if (minutes < 90) return `${minutes.toFixed(1)} min`
  const hours = minutes / 60
  if (hours < 48) return `${hours.toFixed(1)} h`
  const days = hours / 24
  return `${days.toFixed(2)} days`
}