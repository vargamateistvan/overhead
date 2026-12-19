import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  clampDomePan,
  clampDomeZoom,
  DOME_PAN_DEFAULT,
  isDomeZoomedForPan,
  panForZoomAtFocal,
  scaleDomeZoom,
  type DomePan,
} from './domeZoom'

type SetZoom = (value: number | ((prev: number) => number)) => void

type Options = {
  zoom: number
  onZoomChange: SetZoom
  onHeadingDrag?: (deltaDeg: number) => void
  /** Let the dome be dragged at 1x so the full sky can be moved into view. */
  allowRestPan?: boolean
}

type PinchGesture = {
  distance: number
  zoom: number
  pan: DomePan
}

const PAN_CLICK_SUPPRESS_MS = 320
const PAN_DRAG_THRESHOLD_PX = 5

function viewportCenter(rect: DOMRect): { x: number; y: number } {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function focalFromClient(rect: DOMRect, clientX: number, clientY: number): DomePan {
  const c = viewportCenter(rect)
  return { x: clientX - c.x, y: clientY - c.y }
}

export function useDomeZoomSurface({ zoom, onZoomChange, onHeadingDrag, allowRestPan = false }: Options) {
  const allowRestPanRef = useRef(allowRestPan)
  allowRestPanRef.current = allowRestPan
  const rootRef = useRef<HTMLElement | null>(null)
  const surfaceRef = useRef<HTMLDivElement | null>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  const [pan, setPan] = useState<DomePan>(DOME_PAN_DEFAULT)
  const panRef = useRef(pan)
  panRef.current = pan

  const [isGrabbing, setIsGrabbing] = useState(false)
  const [domeSizePx, setDomeSizePx] = useState(0)

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<PinchGesture | null>(null)
  const endDragRef = useRef<(() => void) | null>(null)
  const surfaceZoomRef = useRef(false)
  const prevZoomPropRef = useRef(zoom)
  const suppressSelectUntilRef = useRef(0)
  const dragMovedRef = useRef(false)

  const canPan = isDomeZoomedForPan(zoom) || allowRestPan

  const measureDomePx = () => {
    const el = surfaceRef.current
    if (!el) return 0
    return Math.min(el.clientWidth, el.clientHeight)
  }

  useLayoutEffect(() => {
    const el = surfaceRef.current
    if (!el) return
    const update = () => setDomeSizePx(measureDomePx())
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const applyPan = (next: DomePan) => {
    setPan(clampDomePan(next, zoomRef.current, measureDomePx() || domeSizePx, allowRestPanRef.current))
  }

  const applyZoomAtFocal = (newZoom: number, focal: DomePan) => {
    const oldZoom = zoomRef.current
    const nextZoom = clampDomeZoom(newZoom)
    if (nextZoom === oldZoom) return
    surfaceZoomRef.current = true
    if (!isDomeZoomedForPan(nextZoom) && !allowRestPanRef.current) {
      setPan(DOME_PAN_DEFAULT)
    } else {
      setPan((p) =>
        clampDomePan(
          panForZoomAtFocal(p, oldZoom, nextZoom, focal.x, focal.y),
          nextZoom,
          measureDomePx() || domeSizePx,
          allowRestPanRef.current,
        ),
      )
    }
    onZoomChange(nextZoom)
  }

  const stopDrag = () => {
    endDragRef.current?.()
    endDragRef.current = null
    setIsGrabbing(false)
  }

  const consumeSelectSuppression = (): boolean => {
    if (Date.now() < suppressSelectUntilRef.current) {
      suppressSelectUntilRef.current = 0
      return true
    }
    return false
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
    if (!isDomeZoomedForPan(zoom) && !allowRestPanRef.current) {
      setPan(DOME_PAN_DEFAULT)
      return
    }
    setPan((p) =>
      clampDomePan(
        panForZoomAtFocal(p, oldZoom, zoom, 0, 0),
        zoom,
        measureDomePx() || domeSizePx,
        allowRestPanRef.current,
      ),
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

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    dragMovedRef.current = false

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
    const panDrag = isDomeZoomedForPan(zoomRef.current) || allowRestPanRef.current
    const rotateDrag = Boolean(onHeadingDrag) && !panDrag
    if (!panDrag && !rotateDrag) return

    const pointerId = e.pointerId
    const downX = e.clientX
    const downY = e.clientY
    let lastX = downX
    let lastY = downY
    let dragging = false

    const onMove = (ev: PointerEvent) => {
      if (pointersRef.current.size > 1) return
      if (!dragging) {
        if (Math.hypot(ev.clientX - downX, ev.clientY - downY) < PAN_DRAG_THRESHOLD_PX) return
        dragging = true
        dragMovedRef.current = true
        try {
          surfaceRef.current?.setPointerCapture(pointerId)
        } catch {
          /* ignore */
        }
        if (panDrag) setIsGrabbing(true)
        lastX = ev.clientX
        lastY = ev.clientY
      }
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
      if (dragMovedRef.current) {
        suppressSelectUntilRef.current = Date.now() + PAN_CLICK_SUPPRESS_MS
      }
      try {
        surfaceRef.current?.releasePointerCapture(pointerId)
      } catch {
        /* ignore */
      }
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

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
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
    if (!isDomeZoomedForPan(nextZoom) && !allowRestPanRef.current) {
      setPan(DOME_PAN_DEFAULT)
    } else {
      setPan(
        clampDomePan(
          panForZoomAtFocal(pinch.pan, pinch.zoom, nextZoom, focal.x, focal.y),
          nextZoom,
          measureDomePx() || domeSizePx,
          allowRestPanRef.current,
        ),
      )
    }
    onZoomChange(nextZoom)
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) stopDrag()
  }

  const peekPointerDrag = () => dragMovedRef.current

  return {
    rootRef,
    surfaceRef,
    canPan,
    isGrabbing,
    pan,
    peekPointerDrag,
    consumeSelectSuppression,
    domeSurfaceProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
    domeSizePx,
    transform: `translate(${Math.round(pan.x)}px, ${Math.round(pan.y)}px) scale(${zoom})`,
  }
}