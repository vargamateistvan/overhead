import { useCallback } from 'react'
import {
  aimProject,
  altAzToSvg,
  rotateAzimuthForHeading,
} from './project'
import type { Boresight } from '../sensors/useOrientation'
import type { ViewMode } from '../types'

export function useSkyProjection(
  viewMode: ViewMode,
  headingDeg: number,
  boresight: Boresight | null,
) {
  return useCallback(
    (azimuthDeg: number, elevationDeg: number): { x: number; y: number; visible: boolean } => {
      if (elevationDeg <= 0) return { x: 0, y: 0, visible: false }

      if (viewMode === 'aim' && boresight) {
        return aimProject(
          azimuthDeg,
          elevationDeg,
          boresight.azimuthDeg,
          boresight.elevationDeg,
          boresight.rollDeg,
        )
      }

      const az = rotateAzimuthForHeading(azimuthDeg, headingDeg)
      const { x, y } = altAzToSvg(az, elevationDeg)
      return { x, y, visible: true }
    },
    [viewMode, headingDeg, boresight],
  )
}