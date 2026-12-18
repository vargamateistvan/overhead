import { useMemo } from 'react'
import { HORIZON_R } from './constants'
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

type Props = { headingDeg: number }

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

  return (
    <g id="compass-rose" aria-hidden="true" pointerEvents="none">
      {labels.map((c) => (
        <text
          key={c.label}
          x={c.x}
          y={c.y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={c.label === 'N' ? '#22D3EE' : c.major ? '#CBD5E1' : '#64748B'}
          fontSize={c.major ? 14 : 10}
          fontWeight={c.major ? 700 : 500}
          letterSpacing={c.major ? 0.6 : 0.2}
        >
          {c.label}
        </text>
      ))}
    </g>
  )
}