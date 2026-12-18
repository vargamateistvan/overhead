import { useMemo } from 'react'

export function DomeBezel() {
  const ticks = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = []
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180
      const isMajor = deg % 15 === 0
      const r1 = 410
      const r2 = isMajor ? 401 : 405
      lines.push({
        x1: Math.cos(rad) * r1,
        y1: Math.sin(rad) * r1,
        x2: Math.cos(rad) * r2,
        y2: Math.sin(rad) * r2,
        major: isMajor,
      })
    }
    return lines
  }, [])

  return (
    <g id="bezel-ticks" stroke="#334155" strokeWidth={1}>
      {ticks.map((t, i) => (
        <line
          key={i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.major ? '#475569' : undefined}
        />
      ))}
    </g>
  )
}