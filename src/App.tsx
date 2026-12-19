import { useEffect, useMemo, useState } from 'react'
import { formatAuroraLine } from './data/spaceWeather'
import { useObservingConditions } from './data/useObservingConditions'
import { useSpaceWeather } from './data/useSpaceWeather'
import { useStarInfo } from './data/useStarInfo'
import { CommandBar } from './hud/CommandBar'
import { clampTimeMs, defaultScrubWindow, formatSimTimeLabel } from './hud/timeScrub'
import { Inspector } from './hud/Inspector'
import { SummaryStrip } from './hud/SummaryStrip'
import { computeConstellationSegments, computePlanetsAndLuminaries, computeStars, sunAltitude } from './data/celestial'
import {
  aircraftCallsign,
  aircraftSpeedLabel,
  aircraftSubtitle,
} from './data/aircraft'
import { formatCatalogAgeLine } from './data/catalogFreshness'
import { useAircraftPoll } from './data/useAircraftPoll'
import { filterSatellitesByTier } from './data/satellites'
import { useSatellites } from './data/useSatellites'
import { useGeolocation } from './sensors/useGeolocation'
import { useOrientation } from './sensors/useOrientation'
import { CoffeeWidget } from './CoffeeWidget'
import { clampDomeZoom, DOME_ZOOM_DEFAULT } from './sky/domeZoom'
import { SkyDome } from './sky/SkyDome'
import { formatAzEl } from './sky/project'
import { useSkyProjection } from './sky/useSkyProjection'
import {
  defaultAppSettings,
  loadAppSettings,
  saveAppSettings,
} from './settings/appSettings'
import type { AppLayers, SatelliteTierFilter, SkyTarget, ViewMode } from './types'

function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lon).toFixed(2)}° ${ew}`
}

export default function App() {
  const {
    observer,
    place,
    error,
    usingDeviceLocation,
    locationPinned,
    searchPlace,
    setManual,
    resumeDeviceLocation,
  } = useGeolocation()
  const [initialSettings] = useState(() => loadAppSettings() ?? defaultAppSettings())
  const [live, setLive] = useState(initialSettings.live)
  const [hudHidden, setHudHidden] = useState(initialSettings.hudHidden)
  const [nightVision, setNightVision] = useState(initialSettings.nightVision)
  const [domeZoom, setDomeZoomState] = useState(() =>
    clampDomeZoom(initialSettings.domeZoom ?? DOME_ZOOM_DEFAULT),
  )
  const setDomeZoom = (value: number | ((prev: number) => number)) => {
    setDomeZoomState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value
      return clampDomeZoom(next)
    })
  }
  const [viewMode, setViewMode] = useState<ViewMode>(initialSettings.viewMode)
  const [layers, setLayers] = useState<AppLayers>(initialSettings.layers)
  const [satelliteFilter, setSatelliteFilter] = useState<SatelliteTierFilter>(
    initialSettings.satelliteFilter,
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [lockedId, setLockedId] = useState<string | null>(null)
  const [pausedAt, setPausedAt] = useState(
    () => new Date(initialSettings.pausedAt ?? Date.now()),
  )
  const [scrubWindow, setScrubWindow] = useState(() => {
    const anchor = initialSettings.live ? Date.now() : Date.parse(initialSettings.pausedAt ?? '') || Date.now()
    return defaultScrubWindow(anchor)
  })

  const simTime = live ? new Date() : pausedAt

  const applySimTime = (time: Date) => {
    const ms = clampTimeMs(time.getTime(), scrubWindow.startMs, scrubWindow.endMs)
    setPausedAt(new Date(ms))
    setLive(false)
  }

  const resumeLive = () => {
    setScrubWindow(defaultScrubWindow())
    setLive(true)
  }
  const {
    headingDeg,
    manualHeading,
    setManualHeading,
    resetHeadingNorth,
    manualHeadingDrive,
    boresight,
    needsPermission,
    permissionGranted,
    requestPermission,
  } = useOrientation(viewMode, initialSettings.manualHeading)
  const project = useSkyProjection(viewMode, headingDeg, boresight)

  const { targets: satTargets, catalogMeta, catalogStale, issPassLine } = useSatellites(
    observer,
    simTime,
    live,
  )
  const visibleSatellites = useMemo(
    () => (layers.satellites ? filterSatellitesByTier(satTargets, satelliteFilter) : []),
    [satTargets, layers.satellites, satelliteFilter],
  )

  useEffect(() => {
    document.documentElement.classList.toggle('night-vision', nightVision)
    return () => document.documentElement.classList.remove('night-vision')
  }, [nightVision])

  useEffect(() => {
    saveAppSettings({
      v: 1,
      live,
      pausedAt: live ? undefined : pausedAt.toISOString(),
      hudHidden,
      nightVision,
      viewMode,
      layers,
      satelliteFilter,
      manualHeading,
      domeZoom,
    })
  }, [live, pausedAt, hudHidden, nightVision, viewMode, layers, satelliteFilter, manualHeading, domeZoom])

  const cycleSatelliteLayer = () => {
    if (!layers.satellites) {
      setLayers((l) => ({ ...l, satellites: true }))
      setSatelliteFilter('primary')
      return
    }
    if (satelliteFilter === 'primary') {
      setSatelliteFilter('all')
      return
    }
    if (satelliteFilter === 'all') {
      setSatelliteFilter('minor')
      return
    }
    setLayers((l) => ({ ...l, satellites: false }))
    setSatelliteFilter('primary')
  }
  const aircraftPinIds = useMemo(() => {
    const ids = [selectedId, lockedId].filter((id): id is string => Boolean(id?.startsWith('ac-')))
    return [...new Set(ids)]
  }, [selectedId, lockedId])

  const { aircraft, status: acStatus, message: acMessage } = useAircraftPoll(
    observer,
    live,
    aircraftPinIds,
  )

  const stars = useMemo(
    () => (observer ? computeStars(observer, simTime) : []),
    [observer, simTime.getTime(), live],
  )
  const planets = useMemo(
    () => (observer ? computePlanetsAndLuminaries(observer, simTime) : []),
    [observer, simTime.getTime(), live],
  )
  const constellations = useMemo(
    () => (observer ? computeConstellationSegments(observer, simTime) : []),
    [observer, simTime.getTime()],
  )

  const sunAlt = observer ? sunAltitude(observer, simTime) : -90

  const { conditionsLine } = useObservingConditions(observer, live)
  const spaceWeather = useSpaceWeather(live)
  const spaceWeatherLine =
    observer != null ? formatAuroraLine(spaceWeather, observer.lat, sunAlt) : null

  const aircraftTargets: SkyTarget[] = useMemo(
    () =>
      aircraft.map((ac) => ({
        id: `ac-${ac.hex}`,
        kind: 'aircraft' as const,
        label: aircraftCallsign(ac),
        azimuthDeg: ac.azimuthDeg,
        elevationDeg: ac.elevationDeg,
        badge: `${ac.altFt.toLocaleString()} ft`,
        subtitle: aircraftSubtitle(ac),
        m1Label: 'Ground speed',
        m1Val: aircraftSpeedLabel(ac.speedKt),
        m2Label: 'Azimuth / El',
        m2Val: formatAzEl(ac.azimuthDeg, ac.elevationDeg),
        note: `Mode-S ${ac.hex.toUpperCase()}`,
        headingDeg: ac.trackDeg ?? ac.azimuthDeg,
        altFt: ac.altFt,
        speedKt: ac.speedKt,
      })),
    [aircraft],
  )

  const targetById = useMemo(() => {
    const map = new Map<string, SkyTarget>()
    for (const t of [...stars, ...planets, ...satTargets, ...aircraftTargets]) {
      map.set(t.id, t)
    }
    return map
  }, [stars, planets, satTargets, aircraftTargets])

  const effectiveSelected = lockedId ?? selectedId
  const inspectorTarget = effectiveSelected ? targetById.get(effectiveSelected) ?? null : null

  const selectedHip = inspectorTarget?.kind === 'star' ? inspectorTarget.hip : null
  const { catalogDetails, status: starCatalogStatus } = useStarInfo(selectedHip)

  const planetCount = planets.filter((p) => p.kind === 'planet').length
  const summary = `${aircraft.length} flights · ${planetCount} planets`

  const catalogAge =
    catalogMeta?.stale === true
      ? 'unavailable'
      : catalogMeta?.fetchedAt
        ? formatCatalogAgeLine(catalogMeta.fetchedAt)
        : null

  const coords =
    observer != null
      ? `${formatCoords(observer.lat, observer.lon)} · ${formatSimTimeLabel(simTime)}`
      : 'Waiting for location…'

  return (
    <div
      className={`app-root relative h-dvh w-full overflow-hidden ${
        nightVision
          ? 'bg-[radial-gradient(circle_at_50%_50%,rgb(40_0_0/0.35)_0%,rgb(8_0_0/0.75)_55%,rgb(0_0_0/1)_100%)]'
          : 'bg-[radial-gradient(circle_at_50%_50%,rgb(14_20_32/0.22)_0%,rgb(6_9_14/0.55)_62%,rgb(2_4_8/0.94)_100%)]'
      }`}
    >
      <CoffeeWidget suppressed={nightVision || (inspectorTarget != null && !hudHidden)} />
      <CommandBar
        place={place}
        coords={coords}
        live={live}
        hudHidden={hudHidden}
        layers={layers}
        viewMode={viewMode}
        aimReady={needsPermission}
        motionPermissionGranted={permissionGranted}
        needsLocationInput={observer == null}
        usingDeviceLocation={usingDeviceLocation}
        locationPinned={locationPinned}
        locationError={error}
        simTime={simTime}
        scrubWindowStartMs={scrubWindow.startMs}
        scrubWindowEndMs={scrubWindow.endMs}
        onApplySimTime={applySimTime}
        onResumeLive={resumeLive}
        domeZoom={domeZoom}
        onDomeZoomChange={setDomeZoom}
        onLiveToggle={() =>
          setLive((v) => {
            if (v) {
              const now = Date.now()
              setPausedAt(new Date(now))
              setScrubWindow(defaultScrubWindow(now))
            }
            return !v
          })
        }
        onHudToggle={() => setHudHidden((v) => !v)}
        nightVision={nightVision}
        onNightVisionToggle={() => setNightVision((v) => !v)}
        onLayerToggle={(key) => setLayers((l) => ({ ...l, [key]: !l[key] }))}
        satelliteFilter={satelliteFilter}
        satellitesOn={layers.satellites}
        onSatelliteCycle={cycleSatelliteLayer}
        northUpActive={manualHeadingDrive && Math.round(manualHeading) % 360 === 0}
        onResetHeadingNorth={resetHeadingNorth}
        onViewModeToggle={() => setViewMode((m) => (m === 'overhead' ? 'aim' : 'overhead'))}
        onAimPermission={() => void requestPermission()}
        onSearch={searchPlace}
        onManualCoords={setManual}
        onResumeDeviceLocation={resumeDeviceLocation}
      />

      <div
        className={`sky-stage pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden ${
          nightVision ? 'night-vision-dome' : ''
        }`}
      >
        <SkyDome
        layers={layers}
        stars={stars}
        planets={planets}
        satellites={visibleSatellites}
        aircraft={aircraft}
        constellations={constellations}
        selectedId={effectiveSelected}
        aircraftFocusId={selectedId ?? lockedId}
        project={project}
        sunAlt={sunAlt}
        viewMode={viewMode}
        headingDeg={headingDeg}
        zoom={domeZoom}
        onZoomChange={setDomeZoom}
        onSelect={(id) => setSelectedId(id)}
        onHeadingDrag={(delta) => setManualHeading((h) => (h + delta + 360) % 360)}
        onMotionGesture={() => {
          if (needsPermission && !permissionGranted) void requestPermission()
        }}
        />
      </div>

      <div
        className={`hud-footer pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-row items-end gap-2 p-2 sm:gap-1.5 sm:p-2.5 ${
          inspectorTarget != null && !hudHidden ? 'justify-end' : 'justify-start'
        }`}
      >
        <SummaryStrip
          hidden={hudHidden}
          compact={inspectorTarget != null}
          summary={summary}
          issPassLine={issPassLine}
          catalogAge={catalogAge}
          catalogStale={catalogStale}
          conditionsLine={conditionsLine ?? undefined}
          spaceWeatherLine={spaceWeatherLine ?? undefined}
          aircraftStatus={
            acStatus === 'limited' || acStatus === 'error' ? acMessage : undefined
          }
        />
        {!hudHidden ? (
          <Inspector
            target={inspectorTarget}
            locked={lockedId != null && lockedId === effectiveSelected}
            extraDetails={catalogDetails.length > 0 ? catalogDetails : undefined}
            catalogLoading={starCatalogStatus === 'loading'}
            onClose={() => {
              setSelectedId(null)
              setLockedId(null)
            }}
            onLockToggle={() => {
              if (lockedId === effectiveSelected) setLockedId(null)
              else if (effectiveSelected) setLockedId(effectiveSelected)
            }}
          />
        ) : null}
      </div>
    </div>
  )
}