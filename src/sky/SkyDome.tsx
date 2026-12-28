import { useMemo, type RefObject } from 'react'
import type { MilkyWaySample } from '../data/milkyWay'
import { MilkyWayLayer } from './MilkyWayLayer'
import type { AircraftSample } from '../data/aircraftTrails'
import { useMediaQuery } from '../hooks/useMediaQuery'
import type { AircraftState, SkyTarget } from '../types'
import type { AppLayers, ViewMode } from '../types'
import {
  AIRCRAFT_GLYPH_PATH,
  aircraftCallsign,
  aircraftDisplayScale,
  aircraftSubtitle,
} from '../data/aircraft'
import { CelestialBodyDefs, CelestialBodyGlyph } from './celestialGlyphs'
import { CompassRose } from './CompassRose'
import { DomeAxisLabels } from './DomeAxisLabels'
import {
  ALTITUDE_RING_RADII,
  DOME_ACCENT,
  DOME_ACCENT_SOFT,
  DOME_GRID,
  DOME_GRID_STRONG,
  HORIZON_R,
  DOME_MONO_FONT,
} from './constants'
import { isPrimarySatellite, ISS_SAT_ID } from '../data/satellites'
import { prepareSatellitesForDomeDraw, splitSatellitesForRender } from './satelliteDome'
import {
  clientToDomeViewBox,
  MINOR_SAT_CANVAS_HIT_PX,
  pickNearestSatellite,
  viewBoxHitRadiusFromClientPx,
} from './satelliteCanvas'
import { SatelliteCanvas } from './satelliteCanvasLayer'
import { aircraftDomeLabelPos } from './project'
import {
  celestialNameFontSize,
  domeSvgOversampleScale,
  shouldShowCelestialNames,
  shouldShowStarName,
} from './domeZoom'
import { useDomeZoomSurface } from './useDomeZoomSurface'

type ConstSegment = { id: string; points: { az: number; el: number }[]; visible: boolean }

type ProjectFn = (az: number, el: number) => { x: number; y: number; visible: boolean }

type Props = {
  layers: AppLayers
  stars: SkyTarget[]
  planets: SkyTarget[]
  satellites: SkyTarget[]
  aircraft: AircraftState[]
  aircraftTrail?: AircraftSample[]
  meteors?: SkyTarget[]
  comets?: SkyTarget[]
  milkyWayMesh?: MilkyWaySample[][]
  horizonObstruction?: { az: number; el: number }[]
  constellations: ConstSegment[]
  constellationLabels?: SkyTarget[]
  svgRef?: RefObject<SVGSVGElement | null>
  selectedId: string | null
  /** Clicked or locked aircraft — always show dome labels for this target. */
  aircraftFocusId: string | null
  project: ProjectFn
  sunAlt: number
  viewMode: ViewMode
  headingDeg: number
  zoom: number
  onZoomChange: (value: number | ((prev: number) => number)) => void
  onSelect: (id: string) => void
  onHeadingDrag?: (deltaDeg: number) => void
  onMotionGesture?: () => void
}

export function SkyDome({
  layers,
  stars,
  planets,
  satellites,
  aircraft,
  aircraftTrail = [],
  meteors = [],
  comets = [],
  milkyWayMesh = [],
  horizonObstruction = [],
  constellations,
  constellationLabels = [],
  selectedId,
  aircraftFocusId,
  project,
  svgRef,
  sunAlt,
  viewMode,
  headingDeg,
  zoom,
  onZoomChange,
  onSelect,
  onHeadingDrag,
  onMotionGesture,
}: Props) {
  const daylight = sunAlt > 0
  const coarsePointer = useMediaQuery('(pointer: coarse)')
  const showCelestialNames = shouldShowCelestialNames(zoom)
  const celestialLabelSize = celestialNameFontSize(zoom)
  const {
    rootRef,
    surfaceRef,
    domeSurfaceProps,
    transform,
    domeSizePx,
    canPan,
    isGrabbing,
    consumeSelectSuppression,
    pan,
    peekPointerDrag,
  } = useDomeZoomSurface({
    zoom,
    onZoomChange,
    onHeadingDrag: viewMode === 'overhead' && !coarsePointer ? onHeadingDrag : undefined,
    allowRestPan: coarsePointer,
  })

  const pickTarget = (id: string) => {
    if (consumeSelectSuppression()) return
    onSelect(id)
  }

  const { svgSatellites, canvasSatellites } = useMemo(() => {
    const prepared = prepareSatellitesForDomeDraw(satellites, project, selectedId)
    return splitSatellitesForRender(prepared, selectedId)
  }, [satellites, project, selectedId])

  const maybePickCanvasSatellite = (clientX: number, clientY: number, fromSkyTarget: boolean) => {
    if (fromSkyTarget || canvasSatellites.length === 0) return
    if (peekPointerDrag()) return
    if (consumeSelectSuppression()) return
    const surface = surfaceRef.current
    if (!surface) return
    const rect = surface.getBoundingClientRect()
    const vb = clientToDomeViewBox(clientX, clientY, rect, pan, zoom)
    const hitR = viewBoxHitRadiusFromClientPx(MINOR_SAT_CANVAS_HIT_PX, rect, zoom)
    const id = pickNearestSatellite(canvasSatellites, project, vb.x, vb.y, hitR)
    if (id) onSelect(id)
  }

  const canvasPickTarget = (e: { clientX: number; clientY: number; target: EventTarget | null }) => {
    const fromSkyTarget = Boolean((e.target as Element).closest?.('.sky-target'))
    maybePickCanvasSatellite(e.clientX, e.clientY, fromSkyTarget)
  }

  const obstructionPath = useMemo(() => {
    if (horizonObstruction.length < 2) return null
    const inner: string[] = []
    const outer: string[] = []
    for (const pt of horizonObstruction) {
      const pi = project(pt.az % 360, pt.el)
      if (pi.visible) inner.push(`${pi.x},${pi.y}`)
    }
    for (let i = horizonObstruction.length - 1; i >= 0; i--) {
      const pt = horizonObstruction[i]
      const po = project(pt.az % 360, 0)
      if (po.visible) outer.push(`${po.x},${po.y}`)
    }
    if (inner.length < 2 || outer.length < 2) return null
    return `${inner.join(' ')} ${outer.join(' ')}`
  }, [horizonObstruction, project])

  const trailLine = useMemo(() => {
    if (aircraftTrail.length < 2) return ''
    return aircraftTrail
      .map((s) => project(s.azimuthDeg, s.elevationDeg))
      .filter((p) => p.visible)
      .map((p) => `${p.x},${p.y}`)
      .join(' ')
  }, [aircraftTrail, project])

  const devicePixelRatio =
    typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
  const svgOversample = domeSvgOversampleScale(zoom, devicePixelRatio)
  const svgRasterPx =
    domeSizePx > 0 ? Math.round(domeSizePx * svgOversample) : undefined

  return (
    <main
      ref={rootRef}
      className="flex h-full w-full items-center justify-center overflow-hidden pointer-events-auto touch-none"
    >
      <div
        ref={surfaceRef}
        {...domeSurfaceProps}
        onPointerDown={(e) => {
          onMotionGesture?.()
          domeSurfaceProps.onPointerDown(e)
        }}
        onPointerUp={(e) => domeSurfaceProps.onPointerUp(e)}
        onPointerUpCapture={(e) => {
          if (e.button !== 0) return
          canvasPickTarget(e)
        }}
        onClick={(e) => canvasPickTarget(e)}
        className={`sky-dome-surface relative aspect-square size-[min(100dvw,100dvh)] max-h-[100dvh] max-sm:max-h-full max-sm:size-auto will-change-transform ${
          canPan ? (isGrabbing ? 'cursor-grabbing' : 'cursor-grab') : ''
        }`}
        style={{ transform }}
      >
        <svg
          ref={svgRef}
          viewBox="-470 -470 940 940"
          width={svgRasterPx}
          height={svgRasterPx}
          className="h-full w-full select-none font-mono"
          fontFamily={DOME_MONO_FONT}
          textRendering="geometricPrecision"
          role="img"
          aria-label="Polar overhead sky dome"
        >
          <defs>
            <clipPath id="dome-horizon-clip">
              <circle cx={0} cy={0} r={410} />
            </clipPath>
            <radialGradient id="modern-dome-bg" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={daylight ? '#1a2438' : '#0f1828'}
                stopOpacity={daylight ? 0.55 : 0.42}
              />
              <stop offset="65%" stopColor="#090d14" stopOpacity={0.82} />
              <stop offset="100%" stopColor="#05070c" stopOpacity={0.97} />
            </radialGradient>
            <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={DOME_ACCENT} stopOpacity={0.12} />
              <stop offset="100%" stopColor={DOME_ACCENT} stopOpacity={0} />
            </linearGradient>
            <filter id="glow-cyan" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.75" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-amber" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-emerald" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="mw-soft" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.8" />
            </filter>
            <filter id="mw-bloom" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6.5" />
            </filter>
            <filter id="mw-cloud" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
            <radialGradient id="mw-cloud-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#faf8f2" stopOpacity={0.9} />
              <stop offset="40%" stopColor="#d8e0f0" stopOpacity={0.42} />
              <stop offset="100%" stopColor="#7a8aa8" stopOpacity={0} />
            </radialGradient>
            <radialGradient id="mw-cloud-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e8eef8" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#a8b4cc" stopOpacity={0} />
            </radialGradient>
            <CelestialBodyDefs />
          </defs>

          <circle cx={0} cy={0} r={410} fill="url(#modern-dome-bg)" stroke={DOME_GRID_STRONG} strokeWidth={1.5} />

          <g fill="none" stroke={DOME_GRID} strokeWidth={1} strokeDasharray="4 6">
            {ALTITUDE_RING_RADII.map((r) => (
              <circle key={r} cx={0} cy={0} r={r} />
            ))}
          </g>

          <g stroke={DOME_GRID} strokeWidth={1} opacity={0.65}>
            <line x1={0} y1={-410} x2={0} y2={410} />
            <line x1={-410} y1={0} x2={410} y2={0} />
          </g>
          {viewMode === 'overhead' ? <DomeAxisLabels /> : null}
          <circle cx={0} cy={0} r={8} fill="none" stroke={DOME_ACCENT} strokeWidth={1} opacity={0.28} />
          <circle cx={0} cy={0} r={2} fill={DOME_ACCENT} opacity={0.55} />

          <g className="radar-sweep-arm">
            <path
              d={`M 0,0 L 0,-${HORIZON_R} A ${HORIZON_R},${HORIZON_R} 0 0,1 215,-349 Z`}
              fill="url(#sweep-grad)"
              opacity={0.3}
            />
            <line x1={0} y1={0} x2={0} y2={-HORIZON_R} stroke={DOME_ACCENT} strokeWidth={1} opacity={0.26} />
          </g>

          {obstructionPath ? (
            <polygon
              points={obstructionPath}
              fill="#02040a"
              fillOpacity={0.72}
              stroke="none"
              pointerEvents="none"
            />
          ) : null}

          {layers.milkyWay && milkyWayMesh.length > 0 ? (
            <MilkyWayLayer mesh={milkyWayMesh} project={project} />
          ) : null}

          {layers.constellations ? (
            <g id="layer-constellations" stroke="#3D4A5C" strokeWidth={1.1} fill="none" strokeLinecap="round">
              {constellations.map((seg) => {
                if (!seg.visible) return null
                const pts = seg.points
                  .map((p) => project(p.az, p.el))
                  .filter((p) => p.visible)
                if (pts.length < 2) return null
                return (
                  <polyline
                    key={seg.id}
                    points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                )
              })}
              {showCelestialNames ? (
                <g
                  id="layer-constellation-labels"
                  fill="#64748B"
                  fontSize={celestialLabelSize}
                  fontFamily={DOME_MONO_FONT}
                  fontWeight={500}
                  stroke="none"
                >
                  {constellationLabels.map((c) => {
                    const pos = project(c.azimuthDeg, c.elevationDeg)
                    if (!pos.visible) return null
                    const selected = selectedId === c.id
                    return (
                      <g
                        key={c.id}
                        className="sky-target"
                        tabIndex={0}
                        onClick={() => pickTarget(c.id)}
                        onKeyDown={(e) => e.key === 'Enter' && onSelect(c.id)}
                      >
                        <circle cx={pos.x} cy={pos.y} r={14} fill="transparent" />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          opacity={selected ? 1 : 0.92}
                          fill={selected ? '#94A3B8' : '#64748B'}
                          fontWeight={selected ? 600 : 500}
                        >
                          {c.label}
                        </text>
                      </g>
                    )
                  })}
                </g>
              ) : null}
            </g>
          ) : null}

          {layers.stars ? (
            <g id="layer-stars">
              {stars.map((star) => {
                const pos = project(star.azimuthDeg, star.elevationDeg)
                if (!pos.visible) return null
                const selected = selectedId === star.id
                const mag = star.magnitude
                const showLabel = shouldShowStarName(zoom, mag, selected)
                const r =
                  mag !== undefined && Number.isFinite(mag) ? Math.max(1.2, 4 - mag) : 2
                return (
                  <g
                    key={star.id}
                    className="sky-target"
                    tabIndex={0}
                    onClick={() => pickTarget(star.id)}
                    onKeyDown={(e) => e.key === 'Enter' && onSelect(star.id)}
                  >
                    <circle cx={pos.x} cy={pos.y} r={r} fill={selected ? '#F1F5F9' : '#94A3B8'} opacity={0.9} />
                    {showLabel ? (
                      <text
                        x={pos.x + 8}
                        y={pos.y + 3}
                        fill="#CBD5E1"
                        fontSize={celestialLabelSize}
                        fontFamily={DOME_MONO_FONT}
                      >
                        {star.label}
                      </text>
                    ) : null}
                  </g>
                )
              })}
            </g>
          ) : null}

          {layers.planets ? (
            <g id="layer-planets">
              {planets.map((p) => {
                const pos = project(p.azimuthDeg, p.elevationDeg)
                if (!pos.visible) return null
                const selected = selectedId === p.id
                const labelColor =
                  p.kind === 'sun' ? '#FCD34D' : p.kind === 'moon' ? '#E4E4E7' : '#FDE68A'
                const labelOffset = p.kind === 'sun' || p.kind === 'moon' ? 14 : 12
                return (
                  <g
                    key={p.id}
                    className="sky-target"
                    tabIndex={0}
                    onClick={() => pickTarget(p.id)}
                    onKeyDown={(e) => e.key === 'Enter' && onSelect(p.id)}
                  >
                    <CelestialBodyGlyph target={p} x={pos.x} y={pos.y} selected={selected} />
                    <circle cx={pos.x} cy={pos.y} r={14} fill="transparent" />
                    <text
                      x={pos.x + labelOffset}
                      y={pos.y + 2}
                      fill={labelColor}
                      fontSize={11}
                      fontWeight={600}
                    >
                      {p.label}
                    </text>
                    {selected && p.phaseLabel ? (
                      <text
                        x={pos.x + labelOffset}
                        y={pos.y + 14}
                        fill="#94A3B8"
                        fontSize={10}
                        fontFamily={DOME_MONO_FONT}
                      >
                        {p.phaseLabel}
                      </text>
                    ) : p.badge && !selected ? (
                      <text
                        x={pos.x + labelOffset}
                        y={pos.y + 14}
                        fill="#64748B"
                        fontSize={10}
                        fontFamily={DOME_MONO_FONT}
                      >
                        {p.badge}
                      </text>
                    ) : null}
                  </g>
                )
              })}
            </g>
          ) : null}

          {layers.satellites ? (
            <g id="layer-satellites">
              {svgSatellites.map((s) => {
                const pos = project(s.azimuthDeg, s.elevationDeg)
                if (!pos.visible) return null
                const isIss = s.id === ISS_SAT_ID
                const selected = selectedId === s.id
                const isPrimary = isPrimarySatellite(s)
                const emphasize = isPrimary || selected
                const dotR = emphasize ? 2.6 : 1.1
                const labelSize = emphasize ? 9 : 8
                const labelWeight = emphasize ? 600 : 500
                const labelDx = isIss ? 11 : emphasize ? 9 : 5
                const label = isIss ? 'ISS' : s.label
                return (
                  <g key={s.id} className="sky-target" tabIndex={0} onClick={() => pickTarget(s.id)}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={emphasize ? 14 : 8}
                      fill="transparent"
                    />
                    {isIss ? (
                      <g transform={`translate(${pos.x}, ${pos.y}) rotate(20)`} filter="url(#glow-cyan)">
                        <circle cx={0} cy={0} r={14} fill="transparent" />
                        <rect x={-8} y={-1.5} width={16} height={3} fill={DOME_ACCENT_SOFT} rx={0.5} />
                        <rect x={-2} y={-6} width={4} height={12} fill={DOME_ACCENT} rx={0.5} />
                      </g>
                    ) : (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={dotR}
                        fill={DOME_ACCENT}
                        opacity={emphasize ? 1 : 0.55}
                        filter={emphasize ? 'url(#glow-cyan)' : undefined}
                      />
                    )}
                    <text
                      x={pos.x + labelDx}
                      y={pos.y - (emphasize ? 2 : 1)}
                      fill={DOME_ACCENT_SOFT}
                      fillOpacity={emphasize ? 1 : 0.75}
                      fontSize={labelSize}
                      fontFamily={DOME_MONO_FONT}
                      fontWeight={labelWeight}
                    >
                      {label}
                    </text>
                    {selected && s.subtitle && !isIss ? (
                      <text
                        x={pos.x + labelDx}
                        y={pos.y + (s.badge ? 16 : 7)}
                        fill="#64748B"
                        fillOpacity={0.95}
                        fontSize={7.5}
                        fontFamily={DOME_MONO_FONT}
                      >
                        {s.subtitle.length > 42 ? `${s.subtitle.slice(0, 40)}…` : s.subtitle}
                      </text>
                    ) : null}
                    {s.badge && !isIss && emphasize ? (
                      <text
                        x={pos.x + labelDx}
                        y={pos.y + 7}
                        fill="#64748B"
                        fillOpacity={0.9}
                        fontSize={10}
                        fontFamily={DOME_MONO_FONT}
                      >
                        {s.badge}
                      </text>
                    ) : null}
                  </g>
                )
              })}
            </g>
          ) : null}

          {layers.meteors ? (
            <g id="layer-meteors">
              {meteors.map((m) => {
                const pos = project(m.azimuthDeg, m.elevationDeg)
                if (!pos.visible) return null
                return (
                  <g key={m.id} className="sky-target" tabIndex={0} onClick={() => pickTarget(m.id)}>
                    <circle cx={pos.x} cy={pos.y} r={5} fill="none" stroke="#a78bfa" strokeWidth={1} />
                    <line x1={pos.x} y1={pos.y} x2={pos.x + 8} y2={pos.y - 6} stroke="#a78bfa" strokeWidth={1} />
                    <text x={pos.x + 10} y={pos.y + 2} fill="#c4b5fd" fontSize={9}>
                      {m.label}
                    </text>
                  </g>
                )
              })}
            </g>
          ) : null}

          {layers.comets ? (
            <g id="layer-comets">
              {comets.map((c) => {
                const pos = project(c.azimuthDeg, c.elevationDeg)
                if (!pos.visible) return null
                const selected = selectedId === c.id
                return (
                  <g key={c.id} className="sky-target" tabIndex={0} onClick={() => pickTarget(c.id)}>
                    <circle cx={pos.x} cy={pos.y} r={selected ? 4 : 3} fill="#93c5fd" opacity={0.9} />
                    <text x={pos.x + 8} y={pos.y + 2} fill="#dbeafe" fontSize={10}>
                      {c.label}
                    </text>
                  </g>
                )
              })}
            </g>
          ) : null}

          {layers.aircraft ? (
            <g id="layer-aircraft">
              {trailLine ? (
                <polyline
                  points={trailLine}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.55}
                  pointerEvents="none"
                />
              ) : null}
              {aircraft.map((ac) => {
                const pos = project(ac.azimuthDeg, ac.elevationDeg)
                if (!pos.visible) return null
                const id = `ac-${ac.hex}`
                const focused = aircraftFocusId === id
                const selected = selectedId === id
                const color = focused || selected ? '#34D399' : '#FBBF24'
                const heading = ac.trackDeg ?? ac.azimuthDeg
                const scale = aircraftDisplayScale(ac.model, ac.altFt)
                const emphasis = focused || selected ? 1.08 : 1
                const iconScale = scale * emphasis
                const rad = ((heading - 90) * Math.PI) / 180
                const trailLen = 48 * iconScale
                const tx = pos.x - Math.cos(rad) * trailLen
                const ty = pos.y - Math.sin(rad) * trailLen
                const labels = aircraftDomeLabelPos(pos.x, pos.y)
                return (
                  <g
                    key={ac.hex}
                    className="sky-target"
                    tabIndex={0}
                    onClick={() => pickTarget(id)}
                  >
                    <line
                      x1={pos.x}
                      y1={pos.y}
                      x2={tx}
                      y2={ty}
                      stroke={color}
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                      opacity={selected ? 0.75 : 0.4}
                    />
                    {focused || selected ? (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={14 + 6 * iconScale}
                        fill="none"
                        stroke="#34D399"
                        strokeWidth={1.2}
                        strokeDasharray="4 3"
                      />
                    ) : null}
                    <path
                      d={AIRCRAFT_GLYPH_PATH}
                      transform={`translate(${pos.x}, ${pos.y}) rotate(${heading}) scale(${iconScale})`}
                      fill={color}
                      filter={focused || selected ? 'url(#glow-emerald)' : 'url(#glow-amber)'}
                    />
                    <text
                      x={labels.line1.x}
                      y={labels.line1.y}
                      textAnchor={labels.textAnchor}
                      fill={focused || selected ? color : '#F1F5F9'}
                      fontFamily={DOME_MONO_FONT}
                      fontSize={11}
                      fontWeight={600}
                    >
                      {aircraftCallsign(ac)}
                    </text>
                    <text
                      x={labels.line2.x}
                      y={labels.line2.y}
                      textAnchor={labels.textAnchor}
                      fill="#CBD5E1"
                      fontFamily={DOME_MONO_FONT}
                      fontSize={10}
                    >
                      {aircraftSubtitle(ac)} · {ac.altFt.toLocaleString()} ft
                    </text>
                  </g>
                )
              })}
            </g>
          ) : null}

          {viewMode === 'overhead' ? <CompassRose headingDeg={headingDeg} /> : null}
        </svg>
        {layers.satellites ? (
          <SatelliteCanvas
            satellites={canvasSatellites}
            project={project}
            domeSizePx={domeSizePx}
            zoom={zoom}
          />
        ) : null}
      </div>
    </main>
  )
}