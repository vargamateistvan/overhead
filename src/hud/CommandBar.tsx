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
  locationError: string | null
  onLiveToggle: () => void
  onHudToggle: () => void
  onLayerToggle: (key: keyof AppLayers) => void
  onAltFilter: (f: AltFilter) => void
  onViewModeToggle: () => void
  onAimPermission: () => void
  onSearch: (q: string) => void
  onManualCoords: (lat: number, lon: number) => void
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
    locationError,
    onLiveToggle,
    onHudToggle,
    onLayerToggle,
    onAltFilter,
    onViewModeToggle,
    onAimPermission,
    onSearch,
    onManualCoords,
  } = props

  return (
    <header className="relative z-20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md pointer-events-none">
      <article className="pointer-events-auto glass-panel px-gutter-md py-gutter-sm flex flex-col sm:flex-row sm:items-center gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="flex items-center justify-center w-8 h-8 rounded-md border border-dark-primary/20 bg-dark-primary/[0.06] text-dark-primary backdrop-blur-sm">
            <span className="material-symbols-outlined text-[14px] leading-[20px]" aria-hidden="true">
              radar
            </span>
          </span>
          <div>
            <h1 className="font-headline text-[15px] leading-[20px] font-semibold text-dark-on-surface">
              {place.label}
            </h1>
            <p className="font-mono text-[12px] leading-[15px] text-dark-on-surface-variant tabular-nums">
              {coords}
            </p>
            {locationError ? (
              <p className="text-[11px] text-dark-tertiary mt-0.5">{locationError}</p>
            ) : null}
          </div>
        </div>

        <form
          className="flex flex-wrap gap-gutter-xs items-center"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const q = String(fd.get('place') ?? '').trim()
            if (q) onSearch(q)
          }}
        >
          <input
            name="place"
            placeholder="Search place"
            className="glass-input min-w-[120px]"
          />
          <button
            type="button"
            className="text-[11px] text-dark-primary underline"
            onClick={() => {
              const lat = Number(prompt('Latitude'))
              const lon = Number(prompt('Longitude'))
              if (Number.isFinite(lat) && Number.isFinite(lon)) onManualCoords(lat, lon)
            }}
          >
            Lat/lon
          </button>
        </form>

        <div className="h-6 w-px bg-white/10 hidden sm:block" />

        <div className="flex items-center gap-gutter-xs flex-wrap">
          <button
            type="button"
            onClick={onLiveToggle}
            className="glass-btn glass-btn-emerald gap-gutter-xs px-gutter-sm py-gutter-xs"
          >
            <span
              className={`w-2 h-2 rounded-full ${live ? 'bg-dark-secondary' : 'bg-dark-outline'}`}
            />
            <span className="font-mono text-[12px] leading-[15px] tabular-nums">
              {live ? 'LIVE' : 'PAUSED'}
            </span>
          </button>
          <button
            type="button"
            onClick={onViewModeToggle}
            className={`glass-btn gap-gutter-xs px-gutter-sm py-gutter-xs font-label text-[12px] ${
              viewMode === 'aim' ? 'glass-btn-cyan' : ''
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              explore
            </span>
            {viewMode === 'aim' ? 'Aim' : 'Overhead'}
          </button>
          {viewMode === 'aim' && aimReady ? (
            <button
              type="button"
              onClick={onAimPermission}
              className="text-[11px] text-dark-primary"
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
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {hudHidden ? 'fullscreen_exit' : 'fullscreen'}
            </span>
          </button>
        </div>
      </article>

      {!hudHidden ? (
        <nav
          aria-label="Sky layers and altitude filters"
          className="pointer-events-auto glass-panel flex flex-wrap items-center gap-gutter-xs p-gutter-xs"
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

          <div className="hidden lg:block h-5 w-px bg-white/15 mx-gutter-xs" />

          {(['all', 'low', 'mid', 'high'] as AltFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              data-alt={f}
              onClick={() => onAltFilter(f)}
              className={`glass-chip px-gutter-sm ${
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
      onClick={onClick}
      className={`glass-chip ${active ? activeClass : ''}`}
    >
      <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
        {icon}
      </span>
      <span>{label}</span>
    </button>
  )
}