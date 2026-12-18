import { useCallback, useEffect, useState } from 'react'
import type { ViewMode } from '../types'

export type Boresight = { azimuthDeg: number; elevationDeg: number }

type OrientState = {
  /** Compass heading: top of screen in overhead mode (degrees, 0 = north). */
  headingDeg: number
  boresight: Boresight | null
  supported: boolean
  needsPermission: boolean
}

function readHeading(e: DeviceOrientationEvent): number | null {
  const ios = e as DeviceOrientationEvent & { webkitCompassHeading?: number }
  const abs = ios.webkitCompassHeading
  if (typeof abs === 'number' && !Number.isNaN(abs)) return abs
  if (e.alpha != null && !Number.isNaN(e.alpha)) {
    return (360 - e.alpha) % 360
  }
  return null
}

function readTilt(e: DeviceOrientationEvent): { beta: number; gamma: number } | null {
  if (e.beta == null || e.gamma == null) return null
  return { beta: e.beta, gamma: e.gamma }
}

export function useOrientation(viewMode: ViewMode, initialManualHeading = 0) {
  const [state, setState] = useState<OrientState>({
    headingDeg: 0,
    boresight: null,
    supported: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
    needsPermission: false,
  })
  const [manualHeading, setManualHeading] = useState(initialManualHeading)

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
      return result === 'granted'
    }
    return true
  }, [])

  useEffect(() => {
    if (viewMode === 'overhead') {
      const onOrient = (e: DeviceOrientationEvent) => {
        const h = readHeading(e)
        if (h != null) {
          setState((s) => ({ ...s, headingDeg: h }))
        }
      }
      window.addEventListener('deviceorientation', onOrient, true)
      return () => window.removeEventListener('deviceorientation', onOrient, true)
    }

    const onOrient = (e: DeviceOrientationEvent) => {
      const h = readHeading(e)
      const tilt = readTilt(e)
      if (h == null || !tilt) return
      const el = Math.max(0, Math.min(90, 90 - Math.abs(tilt.beta - 90)))
      if (tilt.beta < 45) {
        setState((s) => ({ ...s, boresight: null }))
        return
      }
      setState((s) => ({
        ...s,
        headingDeg: h,
        boresight: { azimuthDeg: h, elevationDeg: el },
      }))
    }
    window.addEventListener('deviceorientation', onOrient, true)
    return () => window.removeEventListener('deviceorientation', onOrient, true)
  }, [viewMode])

  const effectiveHeading =
    typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches
      ? manualHeading
      : state.headingDeg

  return {
    headingDeg: effectiveHeading,
    manualHeading,
    setManualHeading,
    boresight: viewMode === 'aim' ? state.boresight : null,
    supported: state.supported,
    needsPermission: state.needsPermission,
    requestPermission,
  }
}