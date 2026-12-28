import type { AppLayers, PlaceInfo, SatelliteTierFilter, SkyTarget, ViewMode } from '../types'
import type { HorizonMask } from '../data/horizonMask'
import { ObserverStation } from './ObserverStation'

type Props = {
  place: PlaceInfo
  latLonLine: string | null
  simTime: Date
  sunAltDeg: number | null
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
  skySearchOpen: boolean
  onSkySearchOpenChange: (open: boolean) => void
  skySearchTargets: SkyTarget[]
  onSkySearchSelect: (id: string) => void
  fullscreenActive: boolean
  onFullscreenToggle: () => void
}

export function CommandBar(props: Props) {
  const {
    place,
    latLonLine,
    simTime,
    sunAltDeg,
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
    skySearchOpen,
    onSkySearchOpenChange,
    skySearchTargets,
    onSkySearchSelect,
    fullscreenActive,
    onFullscreenToggle,
  } = props

  return (
    <header className="hud-shell lg:flex-row lg:items-start lg:justify-end lg:gap-2">
      <ObserverStation
        place={place}
        latLonLine={latLonLine}
        simTime={simTime}
        sunAltDeg={sunAltDeg}
        viewMode={viewMode}
        aimReady={aimReady}
        motionPermissionGranted={motionPermissionGranted}
        needsLocationInput={needsLocationInput}
        usingDeviceLocation={usingDeviceLocation}
        locationPinned={locationPinned}
        locationError={locationError}
        onHudToggle={onHudToggle}
        onNightVisionToggle={onNightVisionToggle}
        nightVision={nightVision}
        northUpActive={northUpActive}
        onResetHeadingNorth={onResetHeadingNorth}
        onViewModeToggle={onViewModeToggle}
        onAimPermission={onAimPermission}
        onSearch={onSearch}
        onManualCoords={onManualCoords}
        onResumeDeviceLocation={onResumeDeviceLocation}
        horizonMask={horizonMask}
        onHorizonMaskChange={onHorizonMaskChange}
        onExportPng={onExportPng}
        skySearchOpen={skySearchOpen}
        onSkySearchOpenChange={onSkySearchOpenChange}
        skySearchTargets={skySearchTargets}
        onSkySearchSelect={onSkySearchSelect}
        fullscreenActive={fullscreenActive}
        onFullscreenToggle={onFullscreenToggle}
      />

      {!hudHidden ? (
        <nav
          aria-label="Sky layers"
          className="pointer-events-auto hud-layer-rail hud-layer-rail-dock lg:w-auto"
        >
          <div className="hud-layer-rail-scroll sm:p-1.5">
            <LayerChip
              layer="aircraft"
              label="Aircraft"
              shortLabel="Ac"
              icon="flight"
              active={layers.aircraft}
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

type LayerChipLayer =
  | 'aircraft'
  | 'stars'
  | 'constellations'
  | 'planets'
  | 'satellites'
  | 'milkyWay'
  | 'meteors'
  | 'comets'

function layerChipOnClass(layer: LayerChipLayer): string {
  if (layer === 'milkyWay') return 'hud-layer-chip-on-milky-way'
  return `hud-layer-chip-on-${layer}`
}

function LayerChip({
  layer,
  label,
  shortLabel,
  icon,
  active,
  ariaLabel,
  onClick,
}: {
  layer: LayerChipLayer
  label: string
  shortLabel: string
  icon: string
  active: boolean
  ariaLabel?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={ariaLabel ?? label}
      title={label}
      onClick={onClick}
      className={`hud-layer-chip ${active ? layerChipOnClass(layer) : ''}`}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {icon}
      </span>
      <span className="hidden sm:inline">{shortLabel}</span>
    </button>
  )
}