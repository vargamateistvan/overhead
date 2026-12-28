import { useState } from 'react'
import type { HorizonMask } from '../data/horizonMask'
import { classifySunPhase, sunPhaseLabel } from '../data/twilight'
import type { PlaceInfo, SkyTarget, ViewMode } from '../types'
import { formatSimTimeLabel } from './timeScrub'
import { HorizonMaskEditor } from './HorizonMaskEditor'
import { SkySearch } from './SkySearch'
type Props = {
  place: PlaceInfo
  latLonLine: string | null
  simTime: Date
  sunAltDeg: number | null
  viewMode: ViewMode
  aimReady: boolean
  motionPermissionGranted: boolean
  needsLocationInput: boolean
  usingDeviceLocation: boolean
  locationPinned: boolean
  locationError: string | null
  onHudToggle: () => void
  onNightVisionToggle: () => void
  nightVision: boolean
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
  skySearchOpen: boolean
  onSkySearchOpenChange: (open: boolean) => void
  skySearchTargets: SkyTarget[]
  onSkySearchSelect: (id: string) => void
  fullscreenActive: boolean
  onFullscreenToggle: () => void
}

export function ObserverStation({
  place,
  latLonLine,
  simTime,
  sunAltDeg,
  viewMode,
  aimReady,
  motionPermissionGranted,
  needsLocationInput,
  usingDeviceLocation,
  locationPinned,
  locationError,
  onHudToggle,
  onNightVisionToggle,
  nightVision,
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
  skySearchOpen,
  onSkySearchOpenChange,
  skySearchTargets,
  onSkySearchSelect,
  fullscreenActive,
  onFullscreenToggle,
}: Props) {
  const [changeLocationOpen, setChangeLocationOpen] = useState(false)
  const showLocationForm = needsLocationInput || changeLocationOpen
  const locating = place.label === 'Locating…'

  const sourceLabel = locating
    ? 'Locating…'
    : usingDeviceLocation
      ? 'Device GPS'
      : locationPinned
        ? 'Pinned map'
        : 'Manual coordinates'

  const skyLabel =
    sunAltDeg != null ? sunPhaseLabel(classifySunPhase(sunAltDeg)) : 'Sky phase unknown'
  const timeLabel = formatSimTimeLabel(simTime)

  return (
    <article className="pointer-events-auto hud-station hud-station-observer">
      <div className="flex flex-col gap-2 p-2 sm:p-2.5">
        <header className="flex items-start gap-2 min-w-0">
          <LocationSourceIcon
            usingDeviceLocation={usingDeviceLocation}
            locationPinned={locationPinned}
            locating={locating}
          />
          <div className="min-w-0 flex-1">
            <p className="observer-kicker hud-kicker">Observer</p>
            <h1 className="font-headline text-[14px] leading-tight font-semibold text-dark-on-surface truncate">
              {place.label}
            </h1>
            <p className="observer-source-label mt-0.5 font-label text-[9px] text-dark-on-surface-variant truncate">
              {sourceLabel}
            </p>
          </div>
          {!needsLocationInput && !changeLocationOpen ? (
            <button
              type="button"
              className="hud-ghost-btn shrink-0"
              aria-label="Change location"
              onClick={() => setChangeLocationOpen(true)}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                tune
              </span>
            </button>
          ) : null}
        </header>

        {!showLocationForm ? (
          <>
            <div className="observer-stats grid grid-cols-2 gap-1.5 sm:gap-1.5">
              <ObserverStat
                label="Position"
                value={latLonLine ?? 'Set location'}
                className="observer-stat-position col-span-2"
              />
              <ObserverStat label="Simulation" value={timeLabel} />
              <ObserverStat label="Conditions" value={skyLabel} />
            </div>

            {aimReady && !motionPermissionGranted ? (
              <button
                type="button"
                onClick={onAimPermission}
                className="self-start text-left font-label text-[9px] text-dark-primary hover:underline"
              >
                {viewMode === 'aim'
                  ? 'Enable device motion for aim mode'
                  : 'Enable compass for sky rotation'}
              </button>
            ) : null}

            {!showLocationForm && locationError ? (
              <p className="text-[9px] text-dark-tertiary leading-snug">{locationError}</p>
            ) : null}
          </>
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

        {skySearchOpen && !showLocationForm ? (
          <SkySearch
            open={skySearchOpen}
            onOpenChange={onSkySearchOpenChange}
            targets={skySearchTargets}
            onSelect={onSkySearchSelect}
          />
        ) : null}

        {!showLocationForm ? (
          <div className="hud-toolbar w-full" role="toolbar" aria-label="Display options">
            <button
              type="button"
              onClick={() => onSkySearchOpenChange(!skySearchOpen)}
              className={`hud-toolbar-btn hud-toolbar-btn-icon ${skySearchOpen ? 'hud-toolbar-btn-active' : ''}`}
              aria-pressed={skySearchOpen}
              aria-label="Search sky objects"
              title="Search sky (/)"
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                search
              </span>
            </button>
            <span className="hud-toolbar-divider" aria-hidden="true" />
            <button
              type="button"
              onClick={onViewModeToggle}
              className={`hud-toolbar-btn ${viewMode === 'aim' ? 'hud-toolbar-btn-active' : ''}`}
              aria-pressed={viewMode === 'aim'}
            >
              <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                {viewMode === 'aim' ? 'sensors' : 'radar'}
              </span>
              <span className="font-label text-[10px]">{viewMode === 'aim' ? 'Aim' : 'Map'}</span>
            </button>
            {viewMode === 'overhead' ? (
              <>
                <span className="hud-toolbar-divider" aria-hidden="true" />
                <button
                  type="button"
                  aria-label={northUpActive ? 'Resume compass heading' : 'Point dome north'}
                  onClick={onResetHeadingNorth}
                  className={`hud-toolbar-btn hud-toolbar-btn-icon ${northUpActive ? 'hud-toolbar-btn-active' : ''}`}
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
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
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                nightlight
              </span>
            </button>
            <span className="hud-toolbar-divider" aria-hidden="true" />
            <button
              type="button"
              aria-label="Hide HUD panels"
              onClick={onHudToggle}
              className="hud-toolbar-btn hud-toolbar-btn-icon"
              title="Hide HUD (H)"
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                visibility_off
              </span>
            </button>
            <span className="hud-toolbar-divider" aria-hidden="true" />
            <button
              type="button"
              aria-label={fullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={onFullscreenToggle}
              className={`hud-toolbar-btn hud-toolbar-btn-icon ${fullscreenActive ? 'hud-toolbar-btn-active' : ''}`}
              aria-pressed={fullscreenActive}
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                {fullscreenActive ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>
            <span className="hud-toolbar-divider" aria-hidden="true" />
            <button
              type="button"
              aria-label="Export sky dome as PNG"
              onClick={onExportPng}
              className="hud-toolbar-btn hud-toolbar-btn-icon"
            >
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                download
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}

function ObserverStat({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={`observer-stat glass-inset px-1.5 py-1 max-sm:px-1 max-sm:py-0.5 ${className}`}>
      <span className="observer-stat-label block font-label text-[9px] font-medium text-dark-on-surface-variant max-sm:inline">
        {label}
      </span>
      <span className="observer-stat-value font-mono text-[10px] leading-snug font-semibold text-dark-on-surface tabular-nums break-words max-sm:break-normal">
        {value}
      </span>
    </div>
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