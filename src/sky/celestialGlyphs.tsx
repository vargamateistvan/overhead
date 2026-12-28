import type { SkyTarget } from '../types'

/** Apparent disk radius from magnitude (brighter = larger on the dome). */
export function celestialDiskRadius(target: SkyTarget): number {
  const mag = target.badge ? Number.parseFloat(target.badge) : NaN
  const boost = Number.isFinite(mag) ? Math.max(0, Math.min(4, 3 - mag)) * 0.55 : 0
  if (target.kind === 'sun') return 7 + boost * 0.4
  if (target.kind === 'moon') return 9 + boost * 0.35
  if (target.kind === 'planet') return Math.max(6, 5.5 + boost)
  return 5.5 + boost
}

function fullCirclePath(cx: number, cy: number, r: number): string {
  return `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`
}

/** Lit portion of the lunar disk (0 = new, 1 = full). */
function moonLitPath(cx: number, cy: number, r: number, phase: number, waxing: boolean): string {
  const f = Math.max(0, Math.min(1, phase))
  if (f <= 0.002) return ''
  if (f >= 0.998) return fullCirclePath(cx, cy, r)

  const litOnRight = waxing
  const fold = f <= 0.5 ? f * 2 : (1 - f) * 2
  const rx = r * Math.abs(Math.cos((fold * Math.PI) / 2))
  const outerSweep = litOnRight ? 1 : 0
  const innerSweep = f <= 0.5 ? (litOnRight ? 1 : 0) : litOnRight ? 0 : 1

  return [
    `M ${cx} ${cy - r}`,
    `A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r}`,
    `A ${rx} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`,
    'Z',
  ].join(' ')
}

type GlyphProps = {
  target: SkyTarget
  x: number
  y: number
  selected: boolean
}

export function CelestialBodyDefs() {
  return (
    <>
      <radialGradient id="sun-disk" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#FFF7D6" />
        <stop offset="45%" stopColor="#FCD34D" />
        <stop offset="100%" stopColor="#F59E0B" />
      </radialGradient>
      <radialGradient id="mercury-disk" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#D6D3D1" />
        <stop offset="55%" stopColor="#A8A29E" />
        <stop offset="100%" stopColor="#57534E" />
      </radialGradient>
      <radialGradient id="venus-disk" cx="32%" cy="28%" r="72%">
        <stop offset="0%" stopColor="#FFF8E7" />
        <stop offset="50%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#D6A84B" />
      </radialGradient>
      <radialGradient id="mars-disk" cx="36%" cy="34%" r="68%">
        <stop offset="0%" stopColor="#E8865A" />
        <stop offset="55%" stopColor="#C2410C" />
        <stop offset="100%" stopColor="#7C2D12" />
      </radialGradient>
      <radialGradient id="jupiter-disk" cx="40%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#F5E6D3" />
        <stop offset="22%" stopColor="#D4A574" />
        <stop offset="38%" stopColor="#E8D4B8" />
        <stop offset="52%" stopColor="#B8956B" />
        <stop offset="68%" stopColor="#E6D5C3" />
        <stop offset="82%" stopColor="#A67C52" />
        <stop offset="100%" stopColor="#8B6914" />
      </radialGradient>
      <radialGradient id="saturn-disk" cx="36%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="55%" stopColor="#E8D48B" />
        <stop offset="100%" stopColor="#CA8A04" />
      </radialGradient>
      <radialGradient id="uranus-disk" cx="34%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#D5F5F0" />
        <stop offset="50%" stopColor="#7DD3C0" />
        <stop offset="100%" stopColor="#0F766E" />
      </radialGradient>
      <radialGradient id="neptune-disk" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stopColor="#BFDBFE" />
        <stop offset="50%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </radialGradient>
      <radialGradient id="pluto-disk" cx="36%" cy="34%" r="68%">
        <stop offset="0%" stopColor="#E7D5C4" />
        <stop offset="50%" stopColor="#C4A484" />
        <stop offset="100%" stopColor="#78716C" />
      </radialGradient>
      <radialGradient id="moon-lit" cx="34%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#F4F4F5" />
        <stop offset="55%" stopColor="#D4D4D8" />
        <stop offset="100%" stopColor="#A1A1AA" />
      </radialGradient>
      <radialGradient id="moon-dark" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#3F3F46" />
        <stop offset="100%" stopColor="#18181B" />
      </radialGradient>
      <filter id="glow-sun" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="6" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </>
  )
}

function planetGradientId(target: SkyTarget): string {
  if (target.id === 'planet-mercury') return 'url(#mercury-disk)'
  if (target.id === 'planet-venus') return 'url(#venus-disk)'
  if (target.id === 'planet-mars') return 'url(#mars-disk)'
  if (target.id === 'planet-jupiter') return 'url(#jupiter-disk)'
  if (target.id === 'planet-saturn') return 'url(#saturn-disk)'
  if (target.id === 'planet-uranus') return 'url(#uranus-disk)'
  if (target.id === 'planet-neptune') return 'url(#neptune-disk)'
  if (target.id === 'planet-pluto') return 'url(#pluto-disk)'
  return 'url(#venus-disk)'
}

export function CelestialBodyGlyph({ target, x, y, selected }: GlyphProps) {
  const r = celestialDiskRadius(target)
  const ring = selected ? r + 3 : 0

  if (target.kind === 'sun') {
    return (
      <g>
        <circle cx={x} cy={y} r={r + 5} fill="#FCD34D" opacity={0.22} />
        <circle cx={x} cy={y} r={r} fill="url(#sun-disk)" filter="url(#glow-sun)" />
        {selected ? (
          <circle cx={x} cy={y} r={ring} fill="none" stroke="#FCD34D" strokeWidth={1} opacity={0.7} />
        ) : null}
      </g>
    )
  }

  if (target.kind === 'moon') {
    const phase = target.phaseFraction ?? 1
    const waxing = target.waxing ?? true
    const maskId = `moon-mask-${target.id.replace(/[^a-z0-9-]/gi, '')}`
    const litPath = moonLitPath(x, y, r, phase, waxing)
    return (
      <g>
        <defs>
          <mask id={maskId}>
            <rect x={x - r - 2} y={y - r - 2} width={(r + 2) * 2} height={(r + 2) * 2} fill="black" />
            <path d={litPath || fullCirclePath(x, y, r)} fill="white" />
          </mask>
        </defs>
        <circle cx={x} cy={y} r={r} fill="url(#moon-dark)" />
        <circle cx={x} cy={y} r={r} fill="url(#moon-lit)" mask={`url(#${maskId})`} />
        <circle cx={x} cy={y} r={r} fill="none" stroke="#71717A" strokeWidth={0.4} opacity={0.55} />
        {selected ? (
          <circle cx={x} cy={y} r={ring} fill="none" stroke="#E4E4E7" strokeWidth={1} opacity={0.75} />
        ) : null}
      </g>
    )
  }

  if (target.kind === 'planet') {
    const phase = target.phaseFraction ?? 1
    const waxing = target.waxing ?? true
    const showPhase = phase < 0.98
    const litPath = showPhase ? moonLitPath(x, y, r, phase, waxing) : ''
    const isSaturn = target.id === 'planet-saturn'
    const tilt = target.ringTiltDeg ?? 26

    return (
      <g>
        {isSaturn ? (
          <ellipse
            cx={x}
            cy={y}
            rx={r * 1.85}
            ry={r * 0.42}
            fill="none"
            stroke="#D4C48A"
            strokeWidth={1.1}
            opacity={0.75}
            transform={`rotate(${tilt * 0.35} ${x} ${y})`}
          />
        ) : null}
        {showPhase && litPath ? (
          <>
            <circle cx={x} cy={y} r={r} fill="#1E293B" opacity={0.85} />
            <path d={litPath} fill={planetGradientId(target)} />
          </>
        ) : (
          <circle cx={x} cy={y} r={r} fill={planetGradientId(target)} />
        )}
        <circle cx={x} cy={y} r={r} fill="none" stroke="#000" strokeWidth={0.35} opacity={0.25} />
        {isSaturn ? (
          <ellipse
            cx={x}
            cy={y}
            rx={r * 1.55}
            ry={r * 0.35}
            fill="none"
            stroke="#A89968"
            strokeWidth={0.9}
            opacity={0.85}
            transform={`rotate(${tilt * 0.35} ${x} ${y})`}
          />
        ) : null}
        {target.id === 'planet-jupiter' ? (
          <ellipse cx={x} cy={y + r * 0.1} rx={r * 0.35} ry={r * 0.22} fill="#C2410C" opacity={0.55} />
        ) : null}
        {selected ? (
          <circle cx={x} cy={y} r={ring} fill="none" stroke="#94A3B8" strokeWidth={1} opacity={0.65} />
        ) : null}
      </g>
    )
  }

  return <circle cx={x} cy={y} r={4} fill="#5DA9C4" />
}