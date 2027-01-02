import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { formatAuroraLine } from './data/spaceWeather'
import { useObservingConditions } from './data/useObservingConditions'
import { useSpaceWeather } from './data/useSpaceWeather'
import { useStarInfo } from './data/useStarInfo'
import { CommandBar } from './hud/CommandBar'
import { PlaybackBar } from './hud/PlaybackBar'
import { clampTimeMs, defaultScrubWindow } from './hud/timeScrub'
import { Inspector } from './hud/Inspector'
import { InfoPanel } from './hud/InfoPanel'
import type { AstronomyEvent } from './data/astronomyEvents'
import { KEYBOARD_SHORTCUTS_TEXT, useKeyboardShortcuts } from './hud/useKeyboardShortcuts'
import {
  computeConstellationLabels,
  computeConstellationSegments,
  computePlanetsAndLuminaries,
  computeStars,
  sunAltitude,
} from './data/celestial'
import {
  aircraftCallsign,
  aircraftSpeedLabel,
  aircraftSubtitle,
} from './data/aircraft'
import { formatCatalogAgeLine } from './data/catalogFreshness'
import { useAircraftPoll } from './data/useAircraftPoll'
import { useAircraftTrails } from './data/useAircraftTrails'
import { filterSatellitesByTier, ISS_SAT_ID } from './data/satellites'
import { useSatellites } from './data/useSatellites'
import { useGeolocation } from './sensors/useGeolocation'
import { useOrientation } from './sensors/useOrientation'
import { CoffeeWidget } from './CoffeeWidget'
import { clampDomeZoom, DOME_ZOOM_DEFAULT } from './sky/domeZoom'
import { SkyDome } from './sky/SkyDome'
import { exportDomePng } from './sky/exportDomePng'
import { formatAzEl } from './sky/project'
import { useSkyProjection } from './sky/useSkyProjection'
import {
  defaultAppSettings,
  loadAppSettings,
  saveAppSettings,
  SETTINGS_VERSION,
} from './settings/appSettings'
import type { AppLayers, SatelliteTierFilter, SkyTarget, ViewMode } from './types'
import { appendSeeingHints, formatObservingSummary } from './data/observingQuality'
import { useBortle } from './data/useBortle'
import {
  computeMilkyWayMesh,
  milkyWayVisible,
  moonAltitudeAndLit,
} from './data/milkyWay'
import {
  defaultHorizonMask,
  horizonMaskPolygonPoints,
  isBlockedByHorizon,
  loadHorizonMask,
  saveHorizonMask,
  type HorizonMask,
} from './data/horizonMask'
import { computeMeteorTargets, peakMeteorLine } from './data/meteors'
import { useCometCatalog } from './data/useComets'
import { computeCometTargets } from './data/comets'
import { useFullscreen } from './hooks/useFullscreen'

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
  const [shortcutHint, setShortcutHint] = useState<string | null>(null)
  const [skySearchOpen, setSkySearchOpen] = useState(false)
  const skySearchOpenRef = useRef(skySearchOpen)
  skySearchOpenRef.current = skySearchOpen
  const { active: fullscreenActive, toggle: toggleFullscreen } = useFullscreen()
  const [horizonMask, setHorizonMask] = useState<HorizonMask>(() => defaultHorizonMask())
  const [pausedAt, setPausedAt] = useState(
    () => new Date(initialSettings.pausedAt ?? Date.now()),
  )
  const [scrubWindow, setScrubWindow] = useState(() => {
    const anchor = initialSettings.live ? Date.now() : Date.parse(initialSettings.pausedAt ?? '') || Date.now()
    return defaultScrubWindow(anchor)
  })

  const domeSvgRef = useRef<SVGSVGElement | null>(null)

  const simTime = live ? new Date() : pausedAt

  useEffect(() => {
    if (observer) setHorizonMask(loadHorizonMask(observer))
  }, [observer?.lat, observer?.lon])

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
  const projectBase = useSkyProjection(viewMode, headingDeg, boresight)

  const project = useCallback(
    (azimuthDeg: number, elevationDeg: number) => {
      const base = projectBase(azimuthDeg, elevationDeg)
      if (isBlockedByHorizon(horizonMask, azimuthDeg, elevationDeg)) {
        return { ...base, visible: false }
      }
      return base
    },
    [projectBase, horizonMask],
  )

  const { targets: satTargets, catalogMeta, catalogStale, issPass } = useSatellites(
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
      v: SETTINGS_VERSION,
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
      setSatelliteFilter('all')
      return
    }
    if (satelliteFilter === 'all') {
      setSatelliteFilter('primary')
      return
    }
    if (satelliteFilter === 'primary') {
      setSatelliteFilter('minor')
      return
    }
    setLayers((l) => ({ ...l, satellites: false }))
    setSatelliteFilter('all')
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

  const aircraftFocusHex = selectedId?.startsWith('ac-') ? selectedId : lockedId?.startsWith('ac-') ? lockedId : null
  const observerKey =
    observer != null ? `${observer.lat.toFixed(3)},${observer.lon.toFixed(3)}` : null
  const aircraftTrail = useAircraftTrails(aircraft, live, aircraftFocusHex, observerKey)

  const cometRecords = useCometCatalog()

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
  const constellationLabels = useMemo(
    () =>
      observer && layers.constellations ? computeConstellationLabels(observer, simTime) : [],
    [observer, simTime.getTime(), layers.constellations],
  )
  const meteors = useMemo(
    () => (observer && layers.meteors ? computeMeteorTargets(observer, simTime) : []),
    [observer, simTime.getTime(), layers.meteors],
  )
  const comets = useMemo(
    () => (observer && layers.comets ? computeCometTargets(observer, simTime, cometRecords) : []),
    [observer, simTime.getTime(), layers.comets, cometRecords],
  )

  const sunAlt = observer ? sunAltitude(observer, simTime) : -90
  const moonSky = observer ? moonAltitudeAndLit(observer, simTime) : { alt: 0, litPct: 0 }
  const milkyWayMesh = useMemo(
    () =>
      observer && layers.milkyWay && milkyWayVisible(sunAlt, moonSky.alt, moonSky.litPct)
        ? computeMilkyWayMesh(observer, simTime, 216)
        : [],
    [observer, simTime.getTime(), layers.milkyWay, sunAlt, moonSky],
  )
  const horizonObstruction = useMemo(
    () => horizonMaskPolygonPoints(horizonMask),
    [horizonMask],
  )

  const { conditions, conditionsLine: rawConditionsLine } = useObservingConditions(observer, live)
  const bortle = useBortle(observer, live)
  const conditionsLine = useMemo(() => {
    const summary = formatObservingSummary(conditions, observer, simTime, bortle)
    if (summary) return appendSeeingHints(summary, conditions)
    if (observer && !live) {
      return formatObservingSummary(
        { cloudCoverPct: 0, visibilityM: null, isDay: sunAlt > 0, fetchedAt: '' },
        observer,
        simTime,
        bortle,
      )
    }
    return appendSeeingHints(rawConditionsLine, conditions)
  }, [conditions, observer, simTime, bortle, live, sunAlt, rawConditionsLine])

  const spaceWeather = useSpaceWeather(live)
  const spaceWeatherLine =
    observer != null ? formatAuroraLine(spaceWeather, observer.lat, sunAlt) : null

  const meteorPeakLine = peakMeteorLine(simTime)

  const aircraftTargets: SkyTarget[] = useMemo(
    () =>
      aircraft.map((ac) => {
        const cs = aircraftCallsign(ac)
        const subtitle = aircraftSubtitle(ac)
        const details: { label: string; value: string }[] = [
          { label: 'Altitude', value: `${ac.altFt.toLocaleString()} ft` },
          { label: 'Ground speed', value: aircraftSpeedLabel(ac.speedKt) },
          {
            label: 'Track',
            value:
              ac.trackDeg != null && Number.isFinite(ac.trackDeg)
                ? `${Math.round(ac.trackDeg)}°`
                : '—',
          },
          { label: 'Mode-S', value: ac.hex.toUpperCase() },
        ]
        if (ac.registration) details.push({ label: 'Registration', value: ac.registration })
        if (ac.model) details.push({ label: 'Aircraft type', value: ac.model })
        return {
          id: `ac-${ac.hex}`,
          kind: 'aircraft' as const,
          label: cs,
          azimuthDeg: ac.azimuthDeg,
          elevationDeg: ac.elevationDeg,
          badge: `${ac.altFt.toLocaleString()} ft`,
          subtitle,
          description:
            ac.model != null
              ? `${cs} — ${ac.model}. Position and altitude from live ADS-B over your observer.`
              : `${cs} tracked via ADS-B. Position updates from nearby receivers.`,
          details,
          m1Label: 'Ground speed',
          m1Val: aircraftSpeedLabel(ac.speedKt),
          m2Label: 'Azimuth / El',
          m2Val: formatAzEl(ac.azimuthDeg, ac.elevationDeg),
          note: `Mode-S ${ac.hex.toUpperCase()}`,
          headingDeg: ac.trackDeg ?? ac.azimuthDeg,
          altFt: ac.altFt,
          speedKt: ac.speedKt,
        }
      }),
    [aircraft],
  )

  const skySearchTargets = useMemo(() => {
    const all = [
      ...planets,
      ...stars,
      ...constellationLabels,
      ...satTargets,
      ...meteors,
      ...comets,
      ...aircraftTargets,
    ]
    const seen = new Set<string>()
    return all.filter((t) => {
      if (seen.has(t.id)) return false
      seen.add(t.id)
      return true
    })
  }, [planets, stars, constellationLabels, satTargets, meteors, comets, aircraftTargets])

  const targetById = useMemo(() => {
    const map = new Map<string, SkyTarget>()
    for (const t of [
      ...stars,
      ...planets,
      ...satTargets,
      ...meteors,
      ...comets,
      ...aircraftTargets,
      ...constellationLabels,
    ]) {
      map.set(t.id, t)
    }
    return map
  }, [stars, planets, satTargets, meteors, comets, aircraftTargets, constellationLabels])

  const effectiveSelected = lockedId ?? selectedId
  const inspectorTarget = useMemo(() => {
    if (!effectiveSelected) return null
    if (effectiveSelected.startsWith('sat-')) {
      return satTargets.find((t) => t.id === effectiveSelected) ?? targetById.get(effectiveSelected) ?? null
    }
    return targetById.get(effectiveSelected) ?? null
  }, [effectiveSelected, satTargets, targetById])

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

  const latLonLine =
    observer != null ? formatCoords(observer.lat, observer.lon) : null

  const jumpToTimeMs = (peakTimeMs: number, selectId?: string | null) => {
    let { startMs, endMs } = scrubWindow
    if (peakTimeMs < startMs || peakTimeMs > endMs) {
      const win = defaultScrubWindow(peakTimeMs)
      startMs = win.startMs
      endMs = win.endMs
      setScrubWindow(win)
    }
    const ms = clampTimeMs(peakTimeMs, startMs, endMs)
    setPausedAt(new Date(ms))
    setLive(false)
    if (selectId !== undefined) setSelectedId(selectId)
  }

  const jumpToIssPass = () => {
    if (!issPass) return
    jumpToTimeMs(issPass.peakTimeMs, ISS_SAT_ID)
  }

  const jumpToAstronomyEvent = (event: AstronomyEvent) => {
    if (event.kind === 'issPass') {
      jumpToIssPass()
      return
    }
    const t = Date.parse(event.at)
    if (!Number.isFinite(t)) return
    jumpToTimeMs(t, null)
  }

  const onLiveToggle = () =>
    setLive((v) => {
      if (v) {
        const now = Date.now()
        setPausedAt(new Date(now))
        setScrubWindow(defaultScrubWindow(now))
      }
      return !v
    })

  const keyboardHandlers = useMemo(
    () => ({
      onLiveToggle,
      onHudToggle: () => setHudHidden((v) => !v),
      onNightVisionToggle: () => setNightVision((v) => !v),
      onLayerToggle: (key: keyof AppLayers) => setLayers((l) => ({ ...l, [key]: !l[key] })),
      onClearSelection: () => {
        if (skySearchOpenRef.current) {
          setSkySearchOpen(false)
          return
        }
        setSelectedId(null)
        setLockedId(null)
      },
      onSkySearchToggle: () => setSkySearchOpen((v) => !v),
      onShowShortcuts: () => {
        setShortcutHint(KEYBOARD_SHORTCUTS_TEXT)
        window.setTimeout(() => setShortcutHint(null), 5000)
      },
    }),
    [],
  )
  useKeyboardShortcuts(keyboardHandlers, layers)

  const handleHorizonMaskChange = (mask: HorizonMask) => {
    setHorizonMask(mask)
    if (observer) saveHorizonMask(observer, mask)
  }

  const handleExportPng = async () => {
    const el = domeSvgRef.current
    if (!el) return
    try {
      await exportDomePng(el)
    } catch {
      // ignore
    }
  }

  return (
    <div
      className={`app-root relative flex h-dvh w-full flex-col overflow-hidden ${
        !hudHidden && inspectorTarget ? 'app-inspector-open' : ''
      } ${
        nightVision
          ? 'bg-[radial-gradient(circle_at_50%_50%,rgb(40_0_0/0.35)_0%,rgb(8_0_0/0.75)_55%,rgb(0_0_0/1)_100%)]'
          : 'bg-[radial-gradient(circle_at_50%_50%,rgb(14_20_32/0.22)_0%,rgb(6_9_14/0.55)_62%,rgb(2_4_8/0.94)_100%)]'
      }`}
    >
      <CoffeeWidget suppressed={nightVision || (inspectorTarget != null && !hudHidden)} />
      {shortcutHint ? (
        <p className="pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 rounded-sm bg-black/70 px-3 py-1 font-mono text-[9px] text-dark-on-surface">
          {shortcutHint}
        </p>
      ) : null}
      <CommandBar
        place={place}
        latLonLine={latLonLine}
        simTime={simTime}
        sunAltDeg={sunAlt}
        hudHidden={hudHidden}
        layers={layers}
        viewMode={viewMode}
        aimReady={needsPermission}
        motionPermissionGranted={permissionGranted}
        needsLocationInput={observer == null}
        usingDeviceLocation={usingDeviceLocation}
        locationPinned={locationPinned}
        locationError={error}
        horizonMask={horizonMask}
        onHorizonMaskChange={handleHorizonMaskChange}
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
        onExportPng={() => void handleExportPng()}
        skySearchOpen={skySearchOpen}
        onSkySearchOpenChange={setSkySearchOpen}
        skySearchTargets={skySearchTargets}
        onSkySearchSelect={(id) => {
          setSelectedId(id)
          setLockedId(null)
        }}
        fullscreenActive={fullscreenActive}
        onFullscreenToggle={() => void toggleFullscreen()}
      />

      <div
        className={`sky-stage pointer-events-none relative z-10 flex min-h-0 min-w-0 flex-1 items-start justify-center overflow-visible ${
          nightVision ? 'night-vision-dome' : ''
        }`}
      >
        <SkyDome
          layers={layers}
          stars={stars}
          planets={planets}
          satellites={visibleSatellites}
          aircraft={aircraft}
          aircraftTrail={aircraftTrail}
          meteors={meteors}
          comets={comets}
          milkyWayMesh={milkyWayMesh}
          horizonObstruction={horizonObstruction}
          constellations={constellations}
          constellationLabels={constellationLabels}
          selectedId={effectiveSelected}
          aircraftFocusId={selectedId ?? lockedId}
          project={project}
          sunAlt={sunAlt}
          viewMode={viewMode}
          headingDeg={headingDeg}
          zoom={domeZoom}
          svgRef={domeSvgRef}
          onZoomChange={setDomeZoom}
          onSelect={(id) => setSelectedId(id)}
          onHeadingDrag={(delta) => setManualHeading((h) => (h + delta + 360) % 360)}
          onMotionGesture={() => {
            if (needsPermission && !permissionGranted) void requestPermission()
          }}
        />
      </div>

      <PlaybackBar
        hidden={hudHidden}
        live={live}
        simTime={simTime}
        observer={observer}
        windowStartMs={scrubWindow.startMs}
        windowEndMs={scrubWindow.endMs}
        onSimTime={applySimTime}
        onResumeLive={resumeLive}
        onLiveToggle={onLiveToggle}
      />

      <InfoPanel
        hidden={hudHidden}
        showSummary={inspectorTarget == null}
        nowMs={simTime.getTime()}
        onSelectEvent={jumpToAstronomyEvent}
        summary={summary}
        issPass={
          issPass
            ? { peakTimeMs: issPass.peakTimeMs, peakElDeg: issPass.peakElDeg }
            : null
        }
        meteorPeakLine={meteorPeakLine ?? undefined}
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
          className="hud-corner-panel hud-corner-panel-right"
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
  )
}