import {
  ALTITUDE_RING_RADII,
  DOME_ACCENT,
  HORIZON_R,
  elevationDegForRingRadius,
  DOME_MONO_FONT,
} from './constants'

/** Elevation and azimuth degree labels on the fixed N/E dome axes. */
export function DomeAxisLabels() {
  return (
    <g id="dome-axis-degrees" aria-hidden="true" pointerEvents="none" fontFamily={DOME_MONO_FONT}>
      {ALTITUDE_RING_RADII.map((r) => {
        const el = elevationDegForRingRadius(r)
        return (
          <text
            key={`el-n-${r}`}
            x={-10}
            y={-r}
            textAnchor="end"
            dominantBaseline="central"
            fill="#64748B"
            fontSize={9}
            fontWeight={500}
          >
            {el}°
          </text>
        )
      })}
      <text
        x={-10}
        y={-HORIZON_R + 16}
        textAnchor="end"
        dominantBaseline="central"
        fill="#94A3B8"
        fontSize={9}
        fontWeight={600}
      >
        0°
      </text>
      <text
        x={-10}
        y={-5}
        textAnchor="end"
        dominantBaseline="central"
        fill={DOME_ACCENT}
        fontSize={9}
        fontWeight={600}
        opacity={0.85}
      >
        90°
      </text>

      <text
        x={HORIZON_R - 14}
        y={12}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#94A3B8"
        fontSize={9}
        fontWeight={600}
      >
        90°
      </text>
      <text
        x={-HORIZON_R + 14}
        y={12}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#94A3B8"
        fontSize={9}
        fontWeight={600}
      >
        270°
      </text>
      <text
        x={10}
        y={HORIZON_R - 16}
        textAnchor="start"
        dominantBaseline="central"
        fill="#94A3B8"
        fontSize={9}
        fontWeight={600}
      >
        180°
      </text>
    </g>
  )
}