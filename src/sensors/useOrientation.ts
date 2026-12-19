import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewMode } from '../types'
import {
  iosCompassHeading,
  isAbsoluteOrientationEvent,
  lookDirectionFromOrientation,
  readDeviceAngles,
  screenOrientationAngle,
  shortestHeadingDeltaDeg,
  smoothBoresight,
  smoothHeadingDeg,
  tiltCompensatedHeadingDeg,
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

const HEADING_SMOOTH = 0.32
const BORESIGHT_SMOOTH = 0.28

export function useOrientation(viewMode: ViewMode, initialManualHeading = 0) {
  const [state, setState] = useState<OrientState>({
    headingDeg: 0,
    boresight: null,
    supported: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
    needsPermission: false,
    permissionGranted: false,
  })
  const [manualHeading, setManualHeading] = useState(initialManualHeading)
  /** When true, ignore compass (north-up lock or desktop drag). */
  const [manualHeadingActive, setManualHeadingActive] = useState(false)
  const manualHeadingActiveRef = useRef(manualHeadingActive)
  const deviceHeadingRef = useRef(0)
  const compassOffsetRef = useRef<number | null>(null)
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

    const applySample = (heading: number | null, bore: Boresight | null) => {
      if (heading != null) deviceHeadingRef.current = heading
      setState((s) => ({
        ...s,
        headingDeg: heading != null ? smoothHeadingDeg(s.headingDeg, heading, HEADING_SMOOTH) : s.headingDeg,
        boresight:
          viewMode === 'aim' && bore ? smoothBoresight(s.boresight, bore, BORESIGHT_SMOOTH) : viewMode === 'aim' ? s.boresight : null,
        permissionGranted: true,
      }))
    }

    const headingFromEvent = (e: DeviceOrientationEvent, absolute: boolean): number | null => {
      const iosHeading = iosCompassHeading(e)
      const angles = readDeviceAngles(e)
      const screenAngle = screenOrientationAngle()

      if (iosHeading != null) {
        if (angles) {
          const relative = tiltCompensatedHeadingDeg(angles.alpha, angles.beta, angles.gamma, screenAngle)
          if (relative != null) {
            compassOffsetRef.current = shortestHeadingDeltaDeg(relative, iosHeading)
          }
        }
        return iosHeading
      }

      if (!angles) return null
      const raw = tiltCompensatedHeadingDeg(angles.alpha, angles.beta, angles.gamma, screenAngle)
      if (raw == null) return null
      if (absolute) return raw
      if (compassOffsetRef.current != null) {
        return (raw + compassOffsetRef.current + 360) % 360
      }
      return raw
    }

    const boresightFromEvent = (
      e: DeviceOrientationEvent,
      heading: number | null,
      absolute: boolean,
    ): Boresight | null => {
      const angles = readDeviceAngles(e)
      if (!angles) return null
      const look = lookDirectionFromOrientation(angles.alpha, angles.beta, angles.gamma)
      if (!look) {
        if (heading == null) return null
        return { azimuthDeg: heading, elevationDeg: 0 }
      }
      if (absolute) return look

      const screenAngle = screenOrientationAngle()
      const relativeScreen = tiltCompensatedHeadingDeg(
        angles.alpha,
        angles.beta,
        angles.gamma,
        screenAngle,
      )
      if (relativeScreen == null || heading == null) {
        return heading != null ? { azimuthDeg: heading, elevationDeg: look.elevationDeg } : look
      }
      const delta = shortestHeadingDeltaDeg(relativeScreen, look.azimuthDeg)
      return {
        azimuthDeg: (heading + delta + 360) % 360,
        elevationDeg: look.elevationDeg,
      }
    }

    const onOrient = (e: DeviceOrientationEvent, absolute: boolean) => {
      const heading = headingFromEvent(e, absolute)
      const bore = viewMode === 'aim' ? boresightFromEvent(e, heading, absolute) : null
      if (heading == null && bore == null) return
      applySample(heading, bore)
    }

    const onAbsolute = (e: DeviceOrientationEvent) => {
      sawAbsolute = true
      onOrient(e, true)
    }

    const onRelative = (e: DeviceOrientationEvent) => {
      if (sawAbsolute && !isAbsoluteOrientationEvent(e) && iosCompassHeading(e) == null) return
      onOrient(e, isAbsoluteOrientationEvent(e))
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
    if (manualHeadingActiveRef.current && Math.round(manualHeading) % 360 === 0) {
      setManualHeadingActive(false)
      return
    }
    setManualHeadingActive(true)
    setManualHeading(0)
  }, [manualHeading])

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