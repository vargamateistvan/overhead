import { useState } from 'react'
import type { AppLayers, ViewMode } from '../types'
import type { PlaceInfo } from '../types'

type Props = {
  place: PlaceInfo
  coords: string
  live: boolean
  hudHidden: boolean
  layers: AppLayers
  viewMode: ViewMode
  aimReady: boolean
  needsLocationInput: boolean
  usingDeviceLocation: boolean
  locationPinned: boolean
  locationError: string | null
  onLiveToggle: () => void
  onHudToggle: () => void
  onLayerToggle: (key: keyof AppLayers) => void
  onViewModeToggle: () => void
  onAimPermission: () => void
  onSearch: (q: string) => Promise<boolean>
  onManualCoords: (lat: number, lon: number) => void
  onResumeDeviceLocation: () => void
}

export function CommandBar(props: Props) {
  const {
    place,
    coords,
    live,
    hudHidden,
    layers,
    viewMode,
    aimReady,
    needsLocationInput,
    usingDeviceLocation,
    locationPinned,
    locationError,
    onLiveToggle,
    onHudToggle,
    onLayerToggle,
    onViewModeToggle,
    onAimPermission,
    onSearch,
    onManualCoords,
    onResumeDeviceLocation,
  } = props

  const [changeLocationOpen, setChangeLocationOpen] = useState(false)
  const showLocationForm = needsLocationInput || changeLocationOpen

  return (
    <header className="hud-shell lg:flex-row lg:items-start lg:justify-between">
      <article className="pointer-events-auto glass-panel px-2 py-1.5 flex flex-col gap-1.5 max-w-full sm:max-w-xl">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-2">
          <div className="min-w-0 flex-1 flex flex-col gap-1.5">
            <div className="flex items-start gap-2 min-w-0">
              <LocationSourceIcon
                usingDeviceLocation={usingDeviceLocation}
                locationPinned={locationPinned}
                locating={place.label === 'Locating…'}
              />
              <div className="min-w-0 flex-1">
                <p className="location-field-label mb-0.5">Observer</p>
                <h1 className="font-headline text-[13px] leading-tight font-semibold text-dark-on-surface truncate">
                  {place.label}
                </h1>
                <p className="font-mono text-[10px] leading-tight text-dark-on-surface-variant tabular-nums truncate mt-0.5">
                  {coords}
                </p>
                {!showLocationForm && locationError ? (
                  <p className="text-[9px] text-dark-tertiary mt-1 leading-snug">{locationError}</p>
                ) : null}
              </div>
              {!needsLocationInput && !changeLocationOpen ? (
                <button
                  type="button"
                  className="glass-btn gap-1 px-2 py-0.5 font-label text-[9px] shrink-0"
                  onClick={() => setChangeLocationOpen(true)}
                >
                  <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                    edit_location
                  </span>
                  <span className="max-sm:sr-only">Change</span>
                </button>
              ) : null}
            </div>

            {showLocationForm ? (
              <LocationForm
                required={needsLocationInput}
                canUseDeviceLocation={usingDeviceLocation || locationPinned}
                usingDeviceLocation={usingDeviceLocation}
                locationError={locationError}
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

          <div
            className="hidden sm:block w-px self-stretch min-h-[2.5rem] bg-white/10 shrink-0"
            aria-hidden="true"
          />

          <div className="flex items-center gap-gutter-xs flex-wrap sm:shrink-0 sm:pt-0.5">
            <button
              type="button"
              onClick={onLiveToggle}
              className="glass-btn glass-btn-emerald gap-1 px-2 py-0.5"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${live ? 'bg-dark-secondary' : 'bg-dark-outline'}`}
              />
              <span className="font-mono text-[10px] leading-none tabular-nums">
                {live ? 'LIVE' : 'PAUSED'}
              </span>
            </button>
            <button
              type="button"
              onClick={onViewModeToggle}
              className={`glass-btn gap-1 px-2 py-0.5 font-label text-[10px] ${
                viewMode === 'aim' ? 'glass-btn-cyan' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[11px]" aria-hidden="true">
                explore
              </span>
              {viewMode === 'aim' ? 'Aim' : 'Overhead'}
            </button>
            {viewMode === 'aim' && aimReady ? (
              <button
                type="button"
                onClick={onAimPermission}
                className="text-[9px] text-dark-primary"
              >
                Enable motion
              </button>
            ) : null}
            <button
              type="button"
              aria-label={hudHidden ? 'Show HUD panels' : 'Hide HUD panels'}
              onClick={onHudToggle}
              className="glass-btn-icon"
            >
              <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                {hudHidden ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>
          </div>
        </div>
      </article>

      {!hudHidden ? (
        <nav
          aria-label="Sky layers"
          className="pointer-events-auto glass-panel flex flex-wrap items-center gap-1 p-1 lg:max-w-[calc(100%-1rem)]"
        >
          <LayerChip
            layer="aircraft"
            label="Aircraft"
            icon="flight"
            active={layers.aircraft}
            variant="aircraft"
            onClick={() => onLayerToggle('aircraft')}
          />
          <LayerChip
            layer="stars"
            label="Stars"
            icon="star"
            active={layers.stars}
            onClick={() => onLayerToggle('stars')}
          />
          <LayerChip
            layer="constellations"
            label="Constellations"
            icon="polyline"
            active={layers.constellations}
            onClick={() => onLayerToggle('constellations')}
          />
          <LayerChip
            layer="planets"
            label="Planets"
            icon="public"
            active={layers.planets}
            onClick={() => onLayerToggle('planets')}
          />
          <LayerChip
            layer="satellites"
            label="Satellites"
            icon="satellite_alt"
            active={layers.satellites}
            onClick={() => onLayerToggle('satellites')}
          />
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
    ? 'border-dark-secondary/25 bg-dark-secondary/[0.08] text-dark-secondary'
    : locationPinned
      ? 'border-dark-tertiary/25 bg-dark-tertiary/[0.08] text-dark-tertiary'
      : 'border-dark-primary/20 bg-dark-primary/[0.06] text-dark-primary'

  return (
    <span
      className={`flex shrink-0 items-center justify-center w-8 h-8 rounded-md border backdrop-blur-sm ${tone} ${locating ? 'location-icon-spin [&_.material-symbols-outlined]:animate-spin' : ''}`}
    >
      <span className="material-symbols-outlined text-[15px] leading-none" aria-hidden="true">
        {icon}
      </span>
    </span>
  )
}

function LocationForm({
  required,
  canUseDeviceLocation,
  usingDeviceLocation,
  locationError,
  onSearch,
  onManualCoords,
  onResumeDeviceLocation,
  onClose,
}: {
  required: boolean
  canUseDeviceLocation: boolean
  usingDeviceLocation: boolean
  locationError: string | null
  onSearch: (q: string) => Promise<boolean>
  onManualCoords: (lat: number, lon: number) => void
  onResumeDeviceLocation: () => void
  onClose?: () => void
}) {
  return (
    <section className="location-panel" aria-label="Set observer location">
      <div className="flex items-center justify-between gap-2">
        <p className="font-headline text-[11px] font-semibold text-dark-on-surface">
          {required ? 'Where are you?' : 'Change location'}
        </p>
        {onClose ? (
          <button
            type="button"
            className="glass-btn-icon h-6 w-6"
            aria-label="Close"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
              close
            </span>
          </button>
        ) : null}
      </div>

      {locationError ? (
        <p className="text-[9px] text-dark-tertiary leading-snug -mt-1">{locationError}</p>
      ) : required ? (
        <p className="text-[9px] text-dark-on-surface-variant leading-snug -mt-1">
          Search for a city or enter coordinates to load the sky dome.
        </p>
      ) : null}

      <form
        className="flex flex-col gap-1"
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
        <span className="location-field-label">Place</span>
        <div className="flex gap-1.5">
          <input
            name="place"
            placeholder="City or address"
            className="glass-input min-w-0 flex-1 py-1"
            autoComplete="off"
          />
          <button
            type="submit"
            className="glass-btn glass-btn-cyan px-2.5 py-1 font-label text-[10px] shrink-0"
          >
            Search
          </button>
        </div>
      </form>

      <div className="flex items-center gap-2 py-0.5">
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        <span className="font-label text-[8px] uppercase tracking-wider text-dark-on-surface-variant/80">
          or
        </span>
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
      </div>

      <form
        className="flex flex-col gap-1"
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
        <span className="location-field-label">Coordinates</span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-[1fr_1fr_auto]">
          <input
            name="lat"
            type="text"
            inputMode="decimal"
            placeholder="Latitude"
            className="glass-input w-full py-1"
            autoComplete="off"
          />
          <input
            name="lon"
            type="text"
            inputMode="decimal"
            placeholder="Longitude"
            className="glass-input w-full py-1"
            autoComplete="off"
          />
          <button
            type="submit"
            className="glass-btn col-span-2 sm:col-span-1 px-2.5 py-1 font-label text-[10px]"
          >
            Apply
          </button>
        </div>
      </form>

      {canUseDeviceLocation && !usingDeviceLocation ? (
        <button
          type="button"
          className="w-full glass-btn glass-btn-emerald gap-1.5 px-2 py-1 font-label text-[10px] justify-center"
          onClick={onResumeDeviceLocation}
        >
          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
            my_location
          </span>
          Use my device location
        </button>
      ) : null}
    </section>
  )
}

function LayerChip({
  label,
  icon,
  active,
  variant,
  onClick,
}: {
  layer: string
  label: string
  icon: string
  active: boolean
  variant?: 'aircraft'
  onClick: () => void
}) {
  const activeClass =
    variant === 'aircraft' ? 'glass-chip-on-amber' : 'glass-chip-on-cyan'

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={`glass-chip ${active ? activeClass : ''}`}
    >
      <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
        {icon}
      </span>
      <span className="max-sm:sr-only">{label}</span>
    </button>
  )
}