import { useState } from 'react'
import type { AppLayers, Observer, PlaceInfo, SatelliteTierFilter, ViewMode } from '../types'
import type { HorizonMask } from '../data/horizonMask'
import { HorizonMaskEditor } from './HorizonMaskEditor'
import { DomeZoomControl } from './DomeZoomControl'
import { TimeScrubber } from './TimeScrubber'

type Props = {
  place: PlaceInfo
  coords: string
  observer: Observer | null
  live: boolean
  hudHidden: boolean
  nightVision: boolean
  layers: AppLayers
  viewMode: ViewMode
  aimReady: boolean
  motionPermissionGranted: boolean
  needsLocationInput: boolean
  usingDeviceLocation: boolean
  locationPinned: boolean
  locationError: string | null
  simTime: Date
  scrubWindowStartMs: number
  scrubWindowEndMs: number
  onApplySimTime: (time: Date) => void
  onResumeLive: () => void
  domeZoom: number
  onDomeZoomChange: (zoom: number) => void
  onLiveToggle: () => void
  onHudToggle: () => void
  onNightVisionToggle: () => void
  onLayerToggle: (key: keyof AppLayers) => void
  satellitesOn: boolean
  satelliteFilter: SatelliteTierFilter
  onSatelliteCycle: () => void
  northUpActive: boolean
  onResetHeadingNorth: () => void
  onViewModeToggle: () => void
  onAimPermission: () => void
  onSearch: (q: string) => Promise<boolean>
  onManualCoords: (lat: number, lon: number) => void
  onResumeDeviceLocation: () => void
  horizonMask: HorizonMask
  onHorizonMaskChange: (mask: HorizonMask) => void
  onExportPng: () => void
}

export function CommandBar(props: Props) {
  const {
    place,
    coords,
    observer,
    live,
    hudHidden,
    nightVision,
    layers,
    viewMode,
    aimReady,
    motionPermissionGranted,
    needsLocationInput,
    usingDeviceLocation,
    locationPinned,
    locationError,
    simTime,
    scrubWindowStartMs,
    scrubWindowEndMs,
    onApplySimTime,
    onResumeLive,
    domeZoom,
    onDomeZoomChange,
    onLiveToggle,
    onHudToggle,
    onNightVisionToggle,
    onLayerToggle,
    satellitesOn,
    satelliteFilter,
    onSatelliteCycle,
    northUpActive,
    onResetHeadingNorth,
    onViewModeToggle,
    onAimPermission,
    onSearch,
    onManualCoords,
    onResumeDeviceLocation,
    horizonMask,
    onHorizonMaskChange,
    onExportPng,
  } = props

  const [changeLocationOpen, setChangeLocationOpen] = useState(false)
  const showLocationForm = needsLocationInput || changeLocationOpen
  const locating = place.label === 'Locating…'

  const sourceLabel = locating
    ? 'Locating'
    : usingDeviceLocation
      ? 'Device GPS'
      : locationPinned
        ? 'Pinned'
        : 'Manual'

  return (
    <header className="hud-shell lg:flex-row lg:items-start lg:justify-end lg:gap-2">
      <article className="pointer-events-auto hud-station hud-station-observer lg:mr-auto">
        <div className="flex flex-col gap-1.5 p-2 sm:gap-2 sm:p-2.5">
          <div className="flex flex-col gap-1.5 min-w-0 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <div className="hidden items-center gap-2 min-w-0 sm:flex">
              <LocationSourceIcon
                usingDeviceLocation={usingDeviceLocation}
                locationPinned={locationPinned}
                locating={locating}
              />
              <div className="min-w-0">
                <p className="hud-kicker">Observer</p>
                <p className="font-label text-[9px] text-dark-on-surface-variant truncate">
                  {sourceLabel}
                </p>
              </div>
            </div>

            <div className="hud-toolbar sm:shrink-0" role="toolbar" aria-label="View controls">
              <button
                type="button"
                onClick={onLiveToggle}
                className={`hud-toolbar-btn max-sm:gap-0.5 ${live ? 'hud-toolbar-btn-live' : ''}`}
                aria-pressed={live}
              >
                <span
                  className={`w-1.5 h-1.5 shrink-0 rounded-full max-sm:w-1 max-sm:h-1 ${live ? 'bg-dark-secondary shadow-[0_0_6px] shadow-dark-secondary/80' : 'bg-dark-outline'}`}
                />
                <span className="font-mono text-[10px] tabular-nums max-sm:text-[8px]">
                  {live ? 'LIVE' : 'PAUSE'}
                </span>
              </button>
              <span className="hud-toolbar-divider" aria-hidden="true" />
              <button
                type="button"
                onClick={onViewModeToggle}
                className={`hud-toolbar-btn ${viewMode === 'aim' ? 'hud-toolbar-btn-active' : ''}`}
                aria-pressed={viewMode === 'aim'}
              >
                <span className="material-symbols-outlined text-[12px] max-sm:text-[11px]" aria-hidden="true">
                  {viewMode === 'aim' ? 'sensors' : 'radar'}
                </span>
                <span className="hidden sm:inline font-label text-[10px]">
                  {viewMode === 'aim' ? 'Aim' : 'Overhead'}
                </span>
              </button>
              {viewMode === 'overhead' ? (
                <>
                  <span className="hud-toolbar-divider" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label={northUpActive ? 'Resume compass heading' : 'Point dome north'}
                    title={northUpActive ? 'Resume compass' : 'North up'}
                    onClick={onResetHeadingNorth}
                    className={`hud-toolbar-btn hud-toolbar-btn-icon ${northUpActive ? 'hud-toolbar-btn-active' : ''}`}
                  >
                    <span className="material-symbols-outlined text-[13px] max-sm:text-[12px]" aria-hidden="true">
                      explore
                    </span>
                  </button>
                </>
              ) : null}
              <span className="hud-toolbar-divider" aria-hidden="true" />
              <button
                type="button"
                aria-label={nightVision ? 'Disable red night mode' : 'Enable red night mode'}
                onClick={onNightVisionToggle}
                className={`hud-toolbar-btn hud-toolbar-btn-icon ${nightVision ? 'hud-toolbar-btn-active' : ''}`}
                aria-pressed={nightVision}
                title="Red night mode"
              >
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  nightlight
                </span>
              </button>
              <span className="hud-toolbar-divider" aria-hidden="true" />
              <button
                type="button"
                aria-label={hudHidden ? 'Show HUD panels' : 'Hide HUD panels'}
                onClick={onHudToggle}
                className="hud-toolbar-btn hud-toolbar-btn-icon"
              >
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  {hudHidden ? 'fullscreen_exit' : 'fullscreen'}
                </span>
              </button>
              <span className="hud-toolbar-divider" aria-hidden="true" />
              <button
                type="button"
                aria-label="Export sky dome as PNG"
                title="Export PNG"
                onClick={onExportPng}
                className="hud-toolbar-btn hud-toolbar-btn-icon"
              >
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  download
                </span>
              </button>
            </div>
          </div>

          <DomeZoomControl zoom={domeZoom} onZoomChange={onDomeZoomChange} />

          {aimReady && !motionPermissionGranted ? (
            <button
              type="button"
              onClick={onAimPermission}
              className="self-start font-label text-[9px] text-dark-primary hover:underline"
            >
              {viewMode === 'aim'
                ? 'Enable device motion for aim mode'
                : 'Enable compass for sky rotation'}
            </button>
          ) : null}

          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 min-w-0 sm:hidden">
              <LocationSourceIcon
                usingDeviceLocation={usingDeviceLocation}
                locationPinned={locationPinned}
                locating={locating}
              />
              <h1 className="min-w-0 flex-1 font-headline text-[13px] leading-tight font-semibold text-dark-on-surface truncate">
                {place.label}
              </h1>
              {!needsLocationInput && !changeLocationOpen ? (
                <button
                  type="button"
                  className="hud-ghost-btn shrink-0 px-1.5"
                  aria-label="Change location"
                  onClick={() => setChangeLocationOpen(true)}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    tune
                  </span>
                </button>
              ) : null}
            </div>

            <div className="hidden min-w-0 sm:block">
              <h1 className="font-headline text-[14px] leading-tight font-semibold text-dark-on-surface truncate">
                {place.label}
              </h1>
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <div className="hidden flex-wrap items-center gap-1.5 min-w-0 sm:flex">
                <p className="hud-coords-strip min-w-0 flex-1">{coords}</p>
                {!needsLocationInput && !changeLocationOpen ? (
                  <button
                    type="button"
                    className="hud-ghost-btn shrink-0"
                    onClick={() => setChangeLocationOpen(true)}
                  >
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      tune
                    </span>
                    Change
                  </button>
                ) : null}
              </div>
              {!showLocationForm && locationError ? (
                <p className="text-[9px] text-dark-tertiary leading-snug max-sm:line-clamp-1">
                  {locationError}
                </p>
              ) : null}
            </div>
          </div>

          {!showLocationForm && !needsLocationInput ? (
            <div className={live ? 'hidden sm:block' : undefined}>
              <TimeScrubber
                live={live}
                simTime={simTime}
                observer={observer}
                windowStartMs={scrubWindowStartMs}
                windowEndMs={scrubWindowEndMs}
                onSimTime={onApplySimTime}
                onResumeLive={onResumeLive}
              />
            </div>
          ) : null}

          {showLocationForm ? (
            <LocationForm
              required={needsLocationInput}
              canUseDeviceLocation={usingDeviceLocation || locationPinned}
              usingDeviceLocation={usingDeviceLocation}
              locationError={locationError}
              horizonMask={horizonMask}
              onHorizonMaskChange={onHorizonMaskChange}
              onSearch={onSearch}
              onManualCoords={onManualCoords}
              onResumeDeviceLocation={() => {
                onResumeDeviceLocation()
                setChangeLocationOpen(false)
              }}
              onClose={needsLocationInput ? undefined : () => setChangeLocationOpen(false)}
            />
          ) : null}
        </div>
      </article>

      {!hudHidden ? (
        <nav
          aria-label="Sky layers"
          className="pointer-events-auto hud-layer-rail hud-layer-rail-dock lg:w-auto"
        >
          <div className="hud-layer-rail-scroll p-1 sm:p-1.5">
            <LayerChip
              layer="aircraft"
              label="Aircraft"
              shortLabel="Ac"
              icon="flight"
              active={layers.aircraft}
              variant="aircraft"
              onClick={() => onLayerToggle('aircraft')}
            />
            <LayerChip
              layer="stars"
              label="Stars"
              shortLabel="Stars"
              icon="star"
              active={layers.stars}
              onClick={() => onLayerToggle('stars')}
            />
            <LayerChip
              layer="constellations"
              label="Constellations"
              shortLabel="Const"
              icon="polyline"
              active={layers.constellations}
              onClick={() => onLayerToggle('constellations')}
            />
            <LayerChip
              layer="planets"
              label="Planets"
              shortLabel="Planets"
              icon="public"
              active={layers.planets}
              onClick={() => onLayerToggle('planets')}
            />
            <LayerChip
              layer="satellites"
              label={satelliteLayerLabel(satellitesOn, satelliteFilter)}
              shortLabel={satelliteLayerLabelCompact(satellitesOn, satelliteFilter)}
              icon="satellite_alt"
              active={satellitesOn}
              ariaLabel={satelliteLayerAria(satellitesOn, satelliteFilter)}
              onClick={onSatelliteCycle}
            />
            <LayerChip
              layer="milkyWay"
              label="Milky Way"
              shortLabel="MW"
              icon="blur_on"
              active={layers.milkyWay}
              onClick={() => onLayerToggle('milkyWay')}
            />
            <LayerChip
              layer="meteors"
              label="Meteor showers"
              shortLabel="Meteors"
              icon="flare"
              active={layers.meteors}
              onClick={() => onLayerToggle('meteors')}
            />
            <LayerChip
              layer="comets"
              label="Comets"
              shortLabel="Comets"
              icon="auto_awesome"
              active={layers.comets}
              onClick={() => onLayerToggle('comets')}
            />
          </div>
        </nav>
      ) : null}
    </header>
  )
}

function LocationSourceIcon({
  usingDeviceLocation,
  locationPinned,
  locating,
}: {
  usingDeviceLocation: boolean
  locationPinned: boolean
  locating: boolean
}) {
  const icon = locating
    ? 'progress_activity'
    : usingDeviceLocation
      ? 'my_location'
      : locationPinned
        ? 'pin_drop'
        : 'location_on'
  const tone = usingDeviceLocation
    ? 'hud-source-icon-gps'
    : locationPinned
      ? 'hud-source-icon-pinned'
      : 'hud-source-icon-manual'

  return (
    <span
      className={`hud-source-icon ${tone} ${locating ? 'location-icon-spin [&_.material-symbols-outlined]:animate-spin' : ''}`}
    >
      <span className="material-symbols-outlined text-[16px] leading-none" aria-hidden="true">
        {icon}
      </span>
    </span>
  )
}

type LocationTab = 'search' | 'coords' | 'device' | 'horizon'

function LocationForm({
  required,
  canUseDeviceLocation,
  usingDeviceLocation,
  locationError,
  onSearch,
  onManualCoords,
  onResumeDeviceLocation,
  horizonMask,
  onHorizonMaskChange,
  onClose,
}: {
  required: boolean
  canUseDeviceLocation: boolean
  usingDeviceLocation: boolean
  locationError: string | null
  horizonMask: HorizonMask
  onHorizonMaskChange: (mask: HorizonMask) => void
  onSearch: (q: string) => Promise<boolean>
  onManualCoords: (lat: number, lon: number) => void
  onResumeDeviceLocation: () => void
  onClose?: () => void
}) {
  const showDeviceTab = canUseDeviceLocation && !usingDeviceLocation
  const [tab, setTab] = useState<LocationTab>('search')

  return (
    <section className="hud-location-sheet" aria-label="Set observer location">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-headline text-[12px] font-semibold text-dark-on-surface">
            {required ? 'Set your location' : 'Update observer'}
          </p>
          <p className="mt-0.5 text-[9px] text-dark-on-surface-variant leading-snug max-w-[16rem]">
            {required
              ? 'Search, enter coordinates, or use GPS so the dome aligns with your sky.'
              : 'Changes apply immediately to stars, flights, and passes.'}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="hud-toolbar-btn hud-toolbar-btn-icon shrink-0"
            aria-label="Close"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              close
            </span>
          </button>
        ) : null}
      </div>

      {locationError ? (
        <p className="text-[9px] text-dark-tertiary leading-snug">{locationError}</p>
      ) : null}

      <div className="hud-segments" role="tablist" aria-label="Location input method">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'search'}
          className={`hud-segment ${tab === 'search' ? 'hud-segment-active' : ''}`}
          onClick={() => setTab('search')}
        >
          Search
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'coords'}
          className={`hud-segment ${tab === 'coords' ? 'hud-segment-active' : ''}`}
          onClick={() => setTab('coords')}
        >
          Coordinates
        </button>
        {showDeviceTab ? (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'device'}
            className={`hud-segment ${tab === 'device' ? 'hud-segment-active' : ''}`}
            onClick={() => setTab('device')}
          >
            GPS
          </button>
        ) : null}
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'horizon'}
          className={`hud-segment ${tab === 'horizon' ? 'hud-segment-active' : ''}`}
          onClick={() => setTab('horizon')}
        >
          Horizon
        </button>
      </div>

      {tab === 'search' ? (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const q = String(fd.get('place') ?? '').trim()
            if (!q) return
            void onSearch(q).then((ok) => {
              if (ok) onClose?.()
            })
          }}
        >
          <label className="hud-kicker" htmlFor="hud-place-search">
            City or address
          </label>
          <div className="flex gap-1.5">
            <input
              id="hud-place-search"
              name="place"
              placeholder="e.g. Budapest, Hungary"
              className="hud-field flex-1 min-w-0"
              autoComplete="off"
            />
            <button type="submit" className="hud-action-btn hud-action-btn-primary shrink-0">
              Go
            </button>
          </div>
        </form>
      ) : null}

      {tab === 'coords' ? (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const lat = Number(fd.get('lat'))
            const lon = Number(fd.get('lon'))
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              onManualCoords(lat, lon)
              onClose?.()
            }
          }}
        >
          <span className="hud-kicker">Decimal degrees</span>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              name="lat"
              type="text"
              inputMode="decimal"
              placeholder="Latitude"
              className="hud-field w-full"
              autoComplete="off"
              aria-label="Latitude"
            />
            <input
              name="lon"
              type="text"
              inputMode="decimal"
              placeholder="Longitude"
              className="hud-field w-full"
              autoComplete="off"
              aria-label="Longitude"
            />
          </div>
          <button type="submit" className="hud-action-btn w-full sm:w-auto self-start">
            Apply coordinates
          </button>
        </form>
      ) : null}

      {tab === 'device' && showDeviceTab ? (
        <div className="flex flex-col gap-2">
          <p className="text-[9px] text-dark-on-surface-variant leading-snug">
            Use your device&rsquo;s location for live updates as you move.
          </p>
          <button
            type="button"
            className="hud-action-btn hud-action-btn-gps w-full justify-center gap-1.5"
            onClick={onResumeDeviceLocation}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              my_location
            </span>
            Use device location
          </button>
        </div>
      ) : null}

      {tab === 'horizon' ? (
        <HorizonMaskEditor mask={horizonMask} onChange={onHorizonMaskChange} />
      ) : null}
    </section>
  )
}

function satelliteLayerLabel(on: boolean, tier: SatelliteTierFilter): string {
  if (!on) return 'Satellites'
  if (tier === 'primary') return 'Satellites · Bright'
  if (tier === 'minor') return 'Satellites · Small'
  return 'Satellites · All'
}

function satelliteLayerLabelCompact(on: boolean, tier: SatelliteTierFilter): string {
  if (!on) return 'Sats'
  if (tier === 'primary') return 'Sats+'
  if (tier === 'minor') return 'Sats−'
  return 'Sats*'
}

function satelliteLayerAria(on: boolean, tier: SatelliteTierFilter): string {
  if (!on) return 'Satellites off. Activate to show bright satellites.'
  const tierName = tier === 'primary' ? 'bright only' : tier === 'minor' ? 'small only' : 'all'
  return `Satellites on, ${tierName}. Click to change filter.`
}

function LayerChip({
  label,
  shortLabel,
  icon,
  active,
  variant,
  ariaLabel,
  onClick,
}: {
  layer: string
  label: string
  shortLabel: string
  icon: string
  active: boolean
  variant?: 'aircraft'
  ariaLabel?: string
  onClick: () => void
}) {
  const activeClass =
    variant === 'aircraft' ? 'hud-layer-chip-aircraft' : 'hud-layer-chip-sky'

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={ariaLabel ?? label}
      title={label}
      onClick={onClick}
      className={`hud-layer-chip ${active ? activeClass : ''}`}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {icon}
      </span>
      <span className="hidden sm:inline">{shortLabel}</span>
    </button>
  )
}
