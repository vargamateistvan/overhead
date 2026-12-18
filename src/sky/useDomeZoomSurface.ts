import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  clampDomePan,
  clampDomeZoom,
  DOME_PAN_DEFAULT,
  DOME_ZOOM_DEFAULT,
  panForZoomAtFocal,
  scaleDomeZoom,
  type DomePan,
} from './domeZoom'

type SetZoom = (value: number | ((prev: number) => number)) => void

type Options = {
  zoom: number
  onZoomChange: SetZoom
  onHeadingDrag?: (deltaDeg: number) => void
}

type PinchGesture = {
  distance: number
  zoom: number
  pan: DomePan
}

function viewportCenter(rect: DOMRect): { x: number; y: number } {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function focalFromClient(rect: DOMRect, clientX: number, clientY: number): DomePan {
  const c = viewportCenter(rect)
  return { x: clientX - c.x, y: clientY - c.y }
}

export function useDomeZoomSurface({ zoom, onZoomChange, onHeadingDrag }: Options) {
  const rootRef = useRef<HTMLElement | null>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  const [pan, setPan] = useState<DomePan>(DOME_PAN_DEFAULT)
  const panRef = useRef(pan)
  panRef.current = pan

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<PinchGesture | null>(null)
  const endDragRef = useRef<(() => void) | null>(null)
  const surfaceZoomRef = useRef(false)
  const prevZoomPropRef = useRef(zoom)

  const domeSizePx = () => {
    const el = rootRef.current
    if (!el) return 0
    return Math.min(el.clientWidth, el.clientHeight)
  }

  const applyPan = (next: DomePan) => {
    setPan(clampDomePan(next, zoomRef.current, domeSizePx()))
  }

  const applyZoomAtFocal = (newZoom: number, focal: DomePan) => {
    const oldZoom = zoomRef.current
    const nextZoom = clampDomeZoom(newZoom)
    if (nextZoom === oldZoom) return
    surfaceZoomRef.current = true
    if (nextZoom <= DOME_ZOOM_DEFAULT) {
      setPan(DOME_PAN_DEFAULT)
    } else {
      setPan((p) =>
        clampDomePan(panForZoomAtFocal(p, oldZoom, nextZoom, focal.x, focal.y), nextZoom, domeSizePx()),
      )
    }
    onZoomChange(nextZoom)
  }

  const stopDrag = () => {
    endDragRef.current?.()
    endDragRef.current = null
  }

  useEffect(() => {
    if (surfaceZoomRef.current) {
      surfaceZoomRef.current = false
      prevZoomPropRef.current = zoom
      return
    }
    if (prevZoomPropRef.current === zoom) return
    const oldZoom = prevZoomPropRef.current
    prevZoomPropRef.current = zoom
    if (zoom <= DOME_ZOOM_DEFAULT) {
      setPan(DOME_PAN_DEFAULT)
      return
    }
    setPan((p) =>
      clampDomePan(panForZoomAtFocal(p, oldZoom, zoom, 0, 0), zoom, domeSizePx()),
    )
  }, [zoom])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const focal = focalFromClient(rect, e.clientX, e.clientY)
      const factor = e.deltaY > 0 ? 0.92 : 1.08
      applyZoomAtFocal(scaleDomeZoom(zoomRef.current, factor), focal)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onZoomChange])

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size === 2) {
      stopDrag()
      const [a, b] = [...pointersRef.current.values()]
      pinchRef.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        zoom: zoomRef.current,
        pan: { ...panRef.current },
      }
      return
    }

    stopDrag()
    let lastX = e.clientX
    let lastY = e.clientY
    const panDrag = zoomRef.current > DOME_ZOOM_DEFAULT
    const canRotate = Boolean(onHeadingDrag) && !panDrag

    if (!panDrag && !canRotate) return

    const onMove = (ev: PointerEvent) => {
      if (pointersRef.current.size > 1) return
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      lastX = ev.clientX
      lastY = ev.clientY
      if (panDrag) {
        applyPan({ x: panRef.current.x + dx, y: panRef.current.y + dy })
      } else if (onHeadingDrag) {
        onHeadingDrag(dx * 0.25)
      }
    }
    const onUp = (ev: PointerEvent) => {
      pointersRef.current.delete(ev.pointerId)
      stopDrag()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    endDragRef.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }

  const onPointerMove = (e: ReactPointerEvent) => {
    const prev = pointersRef.current.get(e.pointerId)
    if (!prev) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const pinch = pinchRef.current
    if (pointersRef.current.size !== 2 || !pinch) return

    const [a, b] = [...pointersRef.current.values()]
    const distance = Math.hypot(a.x - b.x, a.y - b.y)
    if (pinch.distance < 4) return

    const rect = rootRef.current?.getBoundingClientRect()
    const focal = rect
      ? focalFromClient(rect, (a.x + b.x) / 2, (a.y + b.y) / 2)
      : DOME_PAN_DEFAULT

    const nextZoom = clampDomeZoom((pinch.zoom * distance) / pinch.distance)
    surfaceZoomRef.current = true
    if (nextZoom <= DOME_ZOOM_DEFAULT) {
      setPan(DOME_PAN_DEFAULT)
    } else {
      setPan(
        clampDomePan(
          panForZoomAtFocal(pinch.pan, pinch.zoom, nextZoom, focal.x, focal.y),
          nextZoom,
          domeSizePx(),
        ),
      )
    }
    onZoomChange(nextZoom)
  }

  const onPointerUp = (e: ReactPointerEvent) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) stopDrag()
  }

  return {
    rootRef,
    surfaceProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
  }
}