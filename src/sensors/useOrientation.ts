import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewMode } from '../types'
import {
  boresightFromDeviceTilt,
  compassHeadingFromEvent,
  smoothHeadingDeg,
  type Boresight,
} from './orientationMath'

export type { Boresight }

type OrientState = {
  /** Compass heading: top of screen in overhead mode (degrees, 0 = north). */
  headingDeg: number
  boresight: Boresight | null
  supported: boolean
  needsPermission: boolean
  permissionGranted: boolean
}

const HEADING_SMOOTH = 0.22

function readTilt(e: DeviceOrientationEvent): { beta: number; gamma: number } | null {
  if (e.beta == null || e.gamma == null) return null
  if (Number.isNaN(e.beta) || Number.isNaN(e.gamma)) return null
  return { beta: e.beta, gamma: e.gamma }
}

export function useOrientation(viewMode: ViewMode, initialManualHeading = 0) {
  const [state, setState] = useState<OrientState>({
    headingDeg: 0,
    boresight: null,
    supported: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
    needsPermission: false,
    permissionGranted: false,
  })
  const [manualHeading, setManualHeading] = useState(initialManualHeading)
  /** When true, use manual heading on touch devices (north reset or dome drag). */
  const [manualHeadingActive, setManualHeadingActive] = useState(false)
  const manualHeadingActiveRef = useRef(manualHeadingActive)
  const deviceHeadingRef = useRef(0)
  manualHeadingActiveRef.current = manualHeadingActive

  useEffect(() => {
    const DO = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>
    }
    setState((s) => ({
      ...s,
      needsPermission: typeof DO.requestPermission === 'function',
    }))
  }, [])

  const requestPermission = useCallback(async () => {
    const DO = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>
    }
    if (typeof DO.requestPermission === 'function') {
      const result = await DO.requestPermission()
      const granted = result === 'granted'
      if (granted) {
        setState((s) => ({ ...s, permissionGranted: true }))
        setManualHeadingActive(false)
      }
      return granted
    }
    setState((s) => ({ ...s, permissionGranted: true }))
    return true
  }, [])

  useEffect(() => {
    let sawAbsolute = false

    const applyHeading = (heading: number) => {
      deviceHeadingRef.current = heading
      setState((s) => {
        const nextHeading = smoothHeadingDeg(s.headingDeg, heading, HEADING_SMOOTH)
        return { ...s, headingDeg: nextHeading, permissionGranted: true }
      })
    }

    const onOrient = (e: DeviceOrientationEvent, trustRelative: boolean) => {
      const h = compassHeadingFromEvent(e, { trustRelativeAlpha: trustRelative })
      if (h != null) applyHeading(h)

      if (viewMode !== 'aim') return

      const tilt = readTilt(e)
      if (h == null || !tilt) {
        setState((s) => ({ ...s, boresight: null }))
        return
      }
      const bore = boresightFromDeviceTilt(h, tilt.beta, tilt.gamma)
      setState((s) => ({ ...s, boresight: bore }))
    }

    const onAbsolute = (e: DeviceOrientationEvent) => {
      sawAbsolute = true
      onOrient(e, false)
    }

    const onRelative = (e: DeviceOrientationEvent) => {
      if (sawAbsolute) {
        const absolute = (e as DeviceOrientationEvent & { absolute?: boolean }).absolute
        if (absolute) {
          onOrient(e, false)
          return
        }
      }
      onOrient(e, true)
    }

    window.addEventListener('deviceorientationabsolute', onAbsolute, true)
    window.addEventListener('deviceorientation', onRelative, true)
    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true)
      window.removeEventListener('deviceorientation', onRelative, true)
    }
  }, [viewMode])

  const prefersManualHeading =
    manualHeadingActive ||
    (typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches)

  const effectiveHeading = prefersManualHeading ? manualHeading : state.headingDeg

  const setManualHeadingDeg = useCallback(
    (value: number | ((prev: number) => number)) => {
      setManualHeadingActive(true)
      setManualHeading((prev) => {
        const base = manualHeadingActiveRef.current ? prev : deviceHeadingRef.current
        return typeof value === 'function' ? value(base) : value
      })
    },
    [],
  )

  const resetHeadingNorth = useCallback(() => {
    setManualHeadingActive(true)
    setManualHeading(0)
  }, [])

  return {
    headingDeg: effectiveHeading,
    manualHeading,
    setManualHeading: setManualHeadingDeg,
    resetHeadingNorth,
    manualHeadingDrive: prefersManualHeading,
    boresight: viewMode === 'aim' ? state.boresight : null,
    supported: state.supported,
    needsPermission: state.needsPermission,
    permissionGranted: state.permissionGranted,
    requestPermission,
  }
}