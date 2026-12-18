import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { clampDomeZoom, scaleDomeZoom } from './domeZoom'

type SetZoom = (value: number | ((prev: number) => number)) => void

type Options = {
  zoom: number
  onZoomChange: SetZoom
  onHeadingDrag?: (deltaDeg: number) => void
}

export function useDomeZoomSurface({ zoom, onZoomChange, onHeadingDrag }: Options) {
  const rootRef = useRef<HTMLElement | null>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const endHeadingDragRef = useRef<(() => void) | null>(null)

  const stopHeadingDrag = () => {
    endHeadingDragRef.current?.()
    endHeadingDragRef.current = null
  }

  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY > 0 ? 0.92 : 1.08
      onZoomChange((z) => scaleDomeZoom(z, factor))
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onZoomChange])

  const onPointerDown = (e: ReactPointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size === 2) {
      stopHeadingDrag()
      const [a, b] = [...pointersRef.current.values()]
      pinchRef.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        zoom: zoomRef.current,
      }
      return
    }

    if (!onHeadingDrag) return
    stopHeadingDrag()

    let lastX = e.clientX
    const onMove = (ev: PointerEvent) => {
      if (pointersRef.current.size > 1) return
      const dx = ev.clientX - lastX
      lastX = ev.clientX
      onHeadingDrag(dx * 0.25)
    }
    const onUp = (ev: PointerEvent) => {
      pointersRef.current.delete(ev.pointerId)
      stopHeadingDrag()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    endHeadingDragRef.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }

  const onPointerMove = (e: ReactPointerEvent) => {
    const prev = pointersRef.current.get(e.pointerId)
    if (!prev) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size !== 2 || !pinchRef.current) return
    const [a, b] = [...pointersRef.current.values()]
    const distance = Math.hypot(a.x - b.x, a.y - b.y)
    if (pinchRef.current.distance < 4) return
    const next = clampDomeZoom((pinchRef.current.zoom * distance) / pinchRef.current.distance)
    onZoomChange(next)
    pinchRef.current = { distance, zoom: next }
  }

  const onPointerUp = (e: ReactPointerEvent) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) stopHeadingDrag()
  }

  return {
    rootRef,
    surfaceProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  }
}