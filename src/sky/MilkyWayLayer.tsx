import { useMemo, type CSSProperties } from 'react'
import {
  buildMilkyWayClouds,
  buildMilkyWayQuads,
  type MilkyWaySample,
} from '../data/milkyWay'

type ProjectFn = (az: number, el: number) => { x: number; y: number; visible: boolean }

type Props = {
  mesh: MilkyWaySample[][]
  project: ProjectFn
}

export function MilkyWayLayer({ mesh, project }: Props) {
  const quads = useMemo(() => buildMilkyWayQuads(mesh, project), [mesh, project])
  const clouds = useMemo(() => buildMilkyWayClouds(mesh, project), [mesh, project])
  const glowQuads = useMemo(() => quads.filter((q) => q.glowOpacity > 0.02), [quads])

  if (quads.length === 0 && clouds.length === 0) return null

  return (
    <g id="layer-milky-way" pointerEvents="none" clipPath="url(#dome-horizon-clip)">
      <g filter="url(#mw-soft)">
        {quads.map((quad, i) => (
          <polygon
            key={`base-${i}`}
            points={quad.points}
            fill={quad.fill}
            fillOpacity={quad.opacity}
          />
        ))}
      </g>
      <g filter="url(#mw-bloom)" style={{ mixBlendMode: 'screen' } satisfies CSSProperties}>
        {glowQuads.map((quad, i) => (
          <polygon
            key={`glow-${i}`}
            points={quad.points}
            fill={quad.fill}
            fillOpacity={quad.glowOpacity}
          />
        ))}
      </g>
      <g filter="url(#mw-cloud)">
        {clouds.map((cloud, i) => (
          <ellipse
            key={i}
            cx={cloud.x}
            cy={cloud.y}
            rx={cloud.rx}
            ry={cloud.ry}
            fill="url(#mw-cloud-glow)"
            opacity={cloud.opacity}
            transform={`rotate(${cloud.rotateDeg} ${cloud.x} ${cloud.y})`}
          />
        ))}
      </g>
      <g filter="url(#mw-cloud)" opacity={0.55} style={{ mixBlendMode: 'screen' } satisfies CSSProperties}>
        {clouds.map((cloud, i) => (
          <ellipse
            key={`halo-${i}`}
            cx={cloud.x}
            cy={cloud.y}
            rx={cloud.rx * 1.35}
            ry={cloud.ry * 1.5}
            fill="url(#mw-cloud-halo)"
            opacity={cloud.opacity * 0.45}
            transform={`rotate(${cloud.rotateDeg} ${cloud.x} ${cloud.y})`}
          />
        ))}
      </g>
    </g>
  )
}