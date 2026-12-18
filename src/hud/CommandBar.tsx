import { useState } from 'react'
import type { AppLayers, ViewMode } from '../types'
import type { AltFilter } from '../sky/project'
import type { PlaceInfo } from '../types'

type Props = {
  place: PlaceInfo
  coords: string
  live: boolean
  hudHidden: boolean
  layers: AppLayers
  altFilter: AltFilter
  viewMode: ViewMode
  aimReady: boolean
  needsLocationInput: boolean
  usingDeviceLocation: boolean
  locationPinned: boolean
  locationError: string | null
  onLiveToggle: () => void
  onHudToggle: () => void
  onLayerToggle: (key: keyof AppLayers) => void
  onAltFilter: (f: AltFilter) => void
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
    altFilter,
    viewMode,
    aimReady,
    needsLocationInput,
    usingDeviceLocation,
    locationPinned,
    locationError,
    onLiveToggle,
    onHudToggle,
    onLayerToggle,
    onAltFilter,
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
      <article className="pointer-events-auto glass-panel px-2 py-1.5 flex flex-col gap-1.5 max-w-full">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span className="flex shrink-0 items-center justify-center w-6 h-6 rounded border border-dark-primary/20 bg-dark-primary/[0.06] text-dark-primary backdrop-blur-sm">
              <span className="material-symbols-outlined text-[12px] leading-none" aria-hidden="true">
                radar
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-headline text-[12px] leading-tight font-semibold text-dark-on-surface truncate flex items-center gap-1">
                {usingDeviceLocation ? (
                  <span
                    className="material-symbols-outlined text-[11px] text-dark-secondary shrink-0"
                    aria-hidden="true"
                    title="Using device location"
                  >
                    my_location
                  </span>
                ) : locationPinned ? (
                  <span
                    className="material-symbols-outlined text-[11px] text-dark-tertiary shrink-0"
                    aria-hidden="true"
                    title="Custom location"
                  >
                    pin_drop
                  </span>
                ) : null}
                <span className="truncate">{place.label}</span>
              </h1>
              <p className="font-mono text-[10px] leading-tight text-dark-on-surface-variant tabular-nums truncate">
                {coords}
              </p>
              {!showLocationForm && locationError ? (
                <p className="text-[9px] text-dark-tertiary mt-0.5 truncate">{locationError}</p>
              ) : null}
            </div>
            {!needsLocationInput && !changeLocationOpen ? (
              <button
                type="button"
                className="glass-btn-icon shrink-0"
                aria-label="Change location"
                title="Change location"
                onClick={() => setChangeLocationOpen(true)}
              >
                <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                  edit_location
                </span>
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-gutter-xs flex-wrap sm:shrink-0">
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

        {showLocationForm ? (
          <LocationForm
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
      </article>

      {!hudHidden ? (
        <nav
          aria-label="Sky layers and altitude filters"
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

          <div className="hidden lg:block h-4 w-px bg-white/15 mx-0.5" />

          {(['all', 'low', 'mid', 'high'] as AltFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              data-alt={f}
              onClick={() => onAltFilter(f)}
              className={`glass-chip ${
                altFilter === f ? 'glass-chip-selected ring-1 ring-dark-primary/25' : ''
              }`}
            >
              {f === 'all' ? 'All' : f === 'low' ? '<5k ft' : f === 'mid' ? '5k–20k' : '>20k ft'}
            </button>
          ))}
        </nav>
      ) : null}
    </header>
  )
}

function LocationForm({
  canUseDeviceLocation,
  usingDeviceLocation,
  locationError,
  onSearch,
  onManualCoords,
  onResumeDeviceLocation,
  onClose,
}: {
  canUseDeviceLocation: boolean
  usingDeviceLocation: boolean
  locationError: string | null
  onSearch: (q: string) => Promise<boolean>
  onManualCoords: (lat: number, lon: number) => void
  onResumeDeviceLocation: () => void
  onClose?: () => void
}) {
  return (
    <div className="flex flex-col gap-1 pt-0.5 border-t border-white/[0.06]">
      {locationError ? (
        <p className="text-[9px] text-dark-tertiary leading-snug">{locationError}</p>
      ) : !usingDeviceLocation ? (
        <p className="text-[9px] text-dark-on-surface-variant leading-snug">
          Search for a place or enter coordinates to show overhead traffic and sky.
        </p>
      ) : null}

      {canUseDeviceLocation && !usingDeviceLocation ? (
        <button
          type="button"
          className="self-start glass-btn glass-btn-emerald gap-1 px-2 py-0.5 font-label text-[10px]"
          onClick={onResumeDeviceLocation}
        >
          <span className="material-symbols-outlined text-[11px]" aria-hidden="true">
            my_location
          </span>
          Use my location
        </button>
      ) : null}

      <form
        className="flex flex-wrap gap-gutter-xs items-center"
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
        <input
          name="place"
          placeholder="Search place"
          className="glass-input min-w-0 flex-1 sm:max-w-[180px]"
          autoComplete="off"
        />
        <button type="submit" className="glass-btn glass-btn-cyan px-2 py-0.5 font-label text-[10px]">
          Go
        </button>
      </form>

      <form
        className="flex flex-wrap gap-gutter-xs items-center"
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
        <input
          name="lat"
          type="text"
          inputMode="decimal"
          placeholder="Lat"
          className="glass-input w-[4.5rem]"
          autoComplete="off"
        />
        <input
          name="lon"
          type="text"
          inputMode="decimal"
          placeholder="Lon"
          className="glass-input w-[4.5rem]"
          autoComplete="off"
        />
        <button type="submit" className="glass-btn px-2 py-0.5 font-label text-[10px]">
          Set coords
        </button>
        {onClose ? (
          <button
            type="button"
            className="glass-btn px-2 py-0.5 font-label text-[10px] ml-auto"
            onClick={onClose}
          >
            Done
          </button>
        ) : null}
      </form>
    </div>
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