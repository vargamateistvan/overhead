import { useMemo } from 'react'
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

  if (quads.length === 0 && clouds.length === 0) return null

  return (
    <g id="layer-milky-way" pointerEvents="none" clipPath="url(#dome-horizon-clip)">
      <g filter="url(#mw-soft)" opacity={1}>
        {quads.map((quad, i) => (
          <polygon
            key={i}
            points={quad.points}
            fill={quad.fill}
            fillOpacity={quad.opacity}
            stroke={quad.fill}
            strokeOpacity={quad.opacity * 0.65}
            strokeWidth={0.8}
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
    </g>
  )
}