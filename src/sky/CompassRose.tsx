import { useMemo } from 'react'
import { DOME_ACCENT, DOME_ACCENT_SOFT, DOME_MONO_FONT, HORIZON_R } from './constants'
import { rotateAzimuthForHeading } from './project'

const DEG = Math.PI / 180

/** Outside the outer radar ring (HORIZON_R + 6) on the bezel margin. */
const LABEL_R = HORIZON_R + 24

const CARDINALS: { label: string; azimuthDeg: number; major: boolean }[] = [
  { label: 'N', azimuthDeg: 0, major: true },
  { label: 'NE', azimuthDeg: 45, major: false },
  { label: 'E', azimuthDeg: 90, major: true },
  { label: 'SE', azimuthDeg: 135, major: false },
  { label: 'S', azimuthDeg: 180, major: true },
  { label: 'SW', azimuthDeg: 225, major: false },
  { label: 'W', azimuthDeg: 270, major: true },
  { label: 'NW', azimuthDeg: 315, major: false },
]

const INTERMEDIATE_AZ_DEG = Array.from({ length: 12 }, (_, i) => i * 30).filter(
  (deg) => !CARDINALS.some((c) => c.azimuthDeg === deg),
)

type Props = { headingDeg: number }

function formatAzDeg(deg: number): string {
  return `${deg.toFixed(0).padStart(3, '0')}°`
}

export function CompassRose({ headingDeg }: Props) {
  const labels = useMemo(
    () =>
      CARDINALS.map((c) => {
        const az = rotateAzimuthForHeading(c.azimuthDeg, headingDeg) * DEG
        return {
          ...c,
          x: LABEL_R * Math.sin(az),
          y: -LABEL_R * Math.cos(az),
        }
      }),
    [headingDeg],
  )

  const intermediate = useMemo(
    () =>
      INTERMEDIATE_AZ_DEG.map((azimuthDeg) => {
        const az = rotateAzimuthForHeading(azimuthDeg, headingDeg) * DEG
        return {
          azimuthDeg,
          x: LABEL_R * Math.sin(az),
          y: -LABEL_R * Math.cos(az),
        }
      }),
    [headingDeg],
  )

  return (
    <g id="compass-rose" aria-hidden="true" pointerEvents="none" fontFamily={DOME_MONO_FONT}>
      {intermediate.map((t) => (
        <text
          key={t.azimuthDeg}
          x={t.x}
          y={t.y}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#64748B"
          fontSize={8}
          fontWeight={500}
        >
          {formatAzDeg(t.azimuthDeg)}
        </text>
      ))}
      {labels.map((c) => (
        <text
          key={c.label}
          x={c.x}
          y={c.y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={c.label === 'N' ? DOME_ACCENT : c.major ? '#CBD5E1' : '#94A3B8'}
          fontSize={c.major ? 14 : 10}
          fontWeight={c.major ? 700 : 500}
          letterSpacing={c.major ? 0.6 : 0.2}
        >
          <tspan x={c.x} dy={c.major ? -5 : -4}>
            {c.label}
          </tspan>
          <tspan
            x={c.x}
            dy={c.major ? 13 : 11}
            fontSize={c.major ? 9 : 8}
            fontWeight={600}
            letterSpacing={0}
            fill={c.label === 'N' ? DOME_ACCENT_SOFT : '#64748B'}
          >
            {formatAzDeg(c.azimuthDeg)}
          </tspan>
        </text>
      ))}
    </g>
  )
}