import { useLayoutEffect, useRef } from 'react'
import type { SkyTarget } from '../types'
import { DOME_ACCENT, DOME_VIEW_HALF, DOME_VIEW_SIZE } from './constants'
import { domeSvgOversampleScale } from './domeZoom'
import { applyDomeCanvasTransform, MINOR_SAT_DOT_RADIUS } from './satelliteCanvas'

type ProjectFn = (az: number, el: number) => { x: number; y: number; visible: boolean }

type Props = {
  satellites: SkyTarget[]
  project: ProjectFn
  domeSizePx: number
  zoom: number
}

export function SatelliteCanvas({ satellites, project, domeSizePx, zoom }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (domeSizePx <= 0 || satellites.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
    const oversample = domeSvgOversampleScale(zoom, dpr)
    const rasterPx = Math.round(domeSizePx * oversample)
    canvas.width = rasterPx * dpr
    canvas.height = rasterPx * dpr
    canvas.style.width = `${domeSizePx}px`
    canvas.style.height = `${domeSizePx}px`

    applyDomeCanvasTransform(ctx, rasterPx, dpr)
    ctx.clearRect(-DOME_VIEW_HALF, -DOME_VIEW_HALF, DOME_VIEW_SIZE, DOME_VIEW_SIZE)
    ctx.fillStyle = DOME_ACCENT
    ctx.globalAlpha = 0.55

    for (const s of satellites) {
      const pos = project(s.azimuthDeg, s.elevationDeg)
      if (!pos.visible) continue
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, MINOR_SAT_DOT_RADIUS, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [satellites, project, domeSizePx, zoom])

  if (satellites.length === 0) return null

  return (
    <canvas
      ref={canvasRef}
      data-testid="satellite-canvas"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-hidden
    />
  )
}