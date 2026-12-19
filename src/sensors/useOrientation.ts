import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewMode } from '../types'
import {
  boresightFromOrientation,
  followFactor,
  iosCompassHeading,
  isAbsoluteOrientationEvent,
  overheadHeadingDeg,
  readDeviceAngles,
  screenOrientationAngle,
  shortestHeadingDeltaDeg,
  smoothBoresight,
  smoothHeadingDeg,
  type Boresight,
} from './orientationMath'

export type { Boresight }

type OrientState = {
  headingDeg: number
  boresight: Boresight | null
  supported: boolean
  needsPermission: boolean
  permissionGranted: boolean
}

type SensorSample = {
  relativeHeading: number | null
  compassHeading: number | null
  boresight: Boresight | null
  atMs: number
}

function touchLikeDevice(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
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
  const [manualHeadingActive, setManualHeadingActive] = useState(false)
  const [sensorActive, setSensorActive] = useState(false)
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
    let frame = 0
    let compassOffset: number | null = null
    let fusedHeading: number | null = null
    let fusedBore: Boresight | null = null
    let lastPublishMs = 0
    const latest: { current: SensorSample | null } = { current: null }

    const publish = (now: number) => {
      frame = 0
      const sample = latest.current
      if (!sample) return

      const dt = lastPublishMs === 0 ? 0.016 : Math.min(0.05, (now - lastPublishMs) / 1000)
      lastPublishMs = now

      let targetHeading = sample.compassHeading
      if (sample.relativeHeading != null && sample.compassHeading != null) {
        const measured = shortestHeadingDeltaDeg(sample.relativeHeading, sample.compassHeading)
        if (compassOffset == null) compassOffset = measured
        else {
          const drift = shortestHeadingDeltaDeg(compassOffset, measured)
          compassOffset += drift * (1 - Math.exp(-dt / 0.7))
        }
        targetHeading = (sample.relativeHeading + compassOffset + 360) % 360
      } else if (sample.relativeHeading != null && compassOffset != null) {
        targetHeading = (sample.relativeHeading + compassOffset + 360) % 360
      } else if (sample.relativeHeading != null && sample.compassHeading == null) {
        targetHeading = sample.relativeHeading
      }

      if (targetHeading != null) {
        if (fusedHeading == null) fusedHeading = targetHeading
        else {
          const delta = shortestHeadingDeltaDeg(fusedHeading, targetHeading)
          fusedHeading = smoothHeadingDeg(fusedHeading, targetHeading, followFactor(delta, dt))
        }
        deviceHeadingRef.current = fusedHeading
      }

      if (viewMode === 'aim' && sample.boresight) {
        if (!fusedBore) fusedBore = sample.boresight
        else {
          const delta = Math.hypot(
            shortestHeadingDeltaDeg(fusedBore.azimuthDeg, sample.boresight.azimuthDeg),
            sample.boresight.elevationDeg - fusedBore.elevationDeg,
          )
          fusedBore = smoothBoresight(fusedBore, sample.boresight, followFactor(delta, dt))
        }
      } else if (viewMode !== 'aim') {
        fusedBore = null
      }

      setSensorActive(true)
      setState((s) => {
        const nextHeading = fusedHeading ?? s.headingDeg
        const headingChanged = Math.abs(shortestHeadingDeltaDeg(s.headingDeg, nextHeading)) > 0.12
        const boreChanged =
          viewMode === 'aim' &&
          fusedBore != null &&
          (s.boresight == null ||
            Math.abs(shortestHeadingDeltaDeg(s.boresight.azimuthDeg, fusedBore.azimuthDeg)) > 0.12 ||
            Math.abs(s.boresight.elevationDeg - fusedBore.elevationDeg) > 0.12 ||
            Math.abs(shortestHeadingDeltaDeg(s.boresight.rollDeg, fusedBore.rollDeg)) > 0.2)
        if (!headingChanged && !boreChanged && s.permissionGranted) return s
        return {
          ...s,
          headingDeg: nextHeading,
          boresight: viewMode === 'aim' ? fusedBore : null,
          permissionGranted: true,
        }
      })
    }

    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(publish)
    }

    const onOrient = (e: DeviceOrientationEvent, absolute: boolean) => {
      const angles = readDeviceAngles(e)
      const screenAngle = screenOrientationAngle()
      const iosHeading = iosCompassHeading(e)
      const relativeHeading = angles
        ? overheadHeadingDeg(angles.alpha, angles.beta, angles.gamma, screenAngle)
        : null
      const compassHeading =
        iosHeading ?? (absolute && relativeHeading != null ? relativeHeading : null)

      let boresight: Boresight | null = null
      if (viewMode === 'aim' && angles) {
        const raw = boresightFromOrientation(angles.alpha, angles.beta, angles.gamma, screenAngle)
        if (raw) {
          const screenRel = relativeHeading
          const screenAbs = compassHeading ?? (compassOffset != null && screenRel != null
            ? (screenRel + compassOffset + 360) % 360
            : screenRel)
          if (!absolute && screenRel != null && screenAbs != null) {
            const delta = shortestHeadingDeltaDeg(screenRel, raw.azimuthDeg)
            boresight = { ...raw, azimuthDeg: (screenAbs + delta + 360) % 360 }
          } else {
            boresight = raw
          }
        }
      }

      if (relativeHeading == null && compassHeading == null && boresight == null) return
      latest.current = {
        relativeHeading,
        compassHeading,
        boresight,
        atMs: performance.now(),
      }
      schedule()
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
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true)
      window.removeEventListener('deviceorientation', onRelative, true)
    }
  }, [viewMode])

  const prefersManualHeading =
    manualHeadingActive ||
    (!sensorActive &&
      !touchLikeDevice() &&
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches)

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