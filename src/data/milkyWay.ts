import { Horizon, Equator, Body, Illumination } from 'astronomy-engine'
import type { Observer } from '../types'
import { toAstroObserver } from './celestial'

const NGP_RA = (192.85948 * Math.PI) / 180
const NGP_DEC = (27.12825 * Math.PI) / 180
const L0 = (32.93192 * Math.PI) / 180

function galacticToEquatorial(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const l = (lDeg * Math.PI) / 180
  const b = (bDeg * Math.PI) / 180
  const sinDec =
    Math.sin(b) * Math.sin(NGP_DEC) + Math.cos(b) * Math.cos(NGP_DEC) * Math.cos(l - L0)
  const dec = Math.asin(sinDec)
  const y = Math.sin(l - L0) * Math.cos(b) * Math.cos(NGP_DEC)
  const x = Math.cos(b) * Math.sin(NGP_DEC) - Math.sin(b) * Math.cos(NGP_DEC) * Math.cos(l - L0)
  const ra = Math.atan2(y, x) + NGP_RA
  return { ra: ((ra * 180) / Math.PI + 360) % 360, dec: (dec * 180) / Math.PI }
}

export type MilkyWaySample = { l: number; b: number; az: number; el: number }

export type MilkyWayQuad = {
  points: string
  fill: string
  opacity: number
  glowOpacity: number
}

export type MilkyWayCloud = {
  x: number
  y: number
  rx: number
  ry: number
  rotateDeg: number
  opacity: number
}

const MESH_LATITUDES_DEG = [-16, -12, -8, -5, -3, -1.5, 0, 1.5, 3, 5, 8, 12, 16] as const

const STAR_CLOUDS: { l: number; b: number; spanDeg: number; opacity: number }[] = [
  { l: 0, b: -1.5, spanDeg: 26, opacity: 0.34 },
  { l: 26, b: -0.8, spanDeg: 14, opacity: 0.22 },
  { l: 50, b: 0.4, spanDeg: 13, opacity: 0.18 },
  { l: 66, b: 0.2, spanDeg: 18, opacity: 0.26 },
  { l: 80, b: 1.2, spanDeg: 16, opacity: 0.2 },
  { l: 112, b: -0.5, spanDeg: 11, opacity: 0.14 },
  { l: 140, b: 1.5, spanDeg: 10, opacity: 0.12 },
  { l: 288, b: -1, spanDeg: 15, opacity: 0.16 },
  { l: 330, b: -2.5, spanDeg: 17, opacity: 0.2 },
]

function wrapLon(lDeg: number): number {
  return ((lDeg % 360) + 360) % 360
}

function lonDelta(lDeg: number): number {
  const l = wrapLon(lDeg)
  return l > 180 ? l - 360 : l
}

function armHighlights(lDeg: number): number {
  const bumps = [
    { l: 0, w: 20, a: 0.28 },
    { l: 66, w: 15, a: 0.2 },
    { l: 140, w: 13, a: 0.13 },
    { l: 220, w: 17, a: 0.11 },
    { l: 300, w: 12, a: 0.09 },
  ]
  let extra = 0
  for (const bump of bumps) {
    const d = lonDelta(lDeg - bump.l)
    extra += bump.a * Math.exp(-(d * d) / (2 * bump.w * bump.w))
  }
  return extra
}

/** Relative surface brightness of the Milky Way at galactic (l, b). */
export function milkyWayIntensity(lDeg: number, bDeg: number): number {
  const l = lonDelta(lDeg)
  const bulge = Math.exp(-(l * l) / (2 * 36 * 36))
  const sigma = 4.8 + 8 * bulge
  const plane = Math.exp(-(bDeg * bDeg) / (2 * sigma * sigma))
  const riftCore = Math.exp(-(bDeg * bDeg) / (2 * 1.55 * 1.55))
  const riftAlong = l > -30 && l < 92 ? 1 : 0.4
  const rift = 1 - 0.62 * riftCore * riftAlong * (0.4 + 0.6 * bulge)
  const base = (0.38 + 0.62 * bulge) * plane * rift
  const arms = armHighlights(lDeg) * plane * (1 - 0.35 * riftCore)
  return Math.min(1, Math.max(0, base + arms))
}

function sampleLatitude(
  obs: ReturnType<typeof toAstroObserver>,
  date: Date,
  bDeg: number,
  steps: number,
): MilkyWaySample[] {
  const pts: MilkyWaySample[] = []
  for (let i = 0; i <= steps; i++) {
    const l = (i / steps) * 360
    const { ra, dec } = galacticToEquatorial(l, bDeg)
    const hor = Horizon(date, obs, ra, dec, 'normal')
    pts.push({ l, b: bDeg, az: hor.azimuth, el: hor.altitude })
  }
  return pts
}

/** Centerline of the galactic plane (legacy / tests). */
export function computeMilkyWayPolyline(
  observer: Observer,
  date: Date,
  steps = 72,
): { az: number; el: number }[] {
  return sampleLatitude(toAstroObserver(observer), date, 0, steps).map(({ az, el }) => ({
    az,
    el: Math.max(0, el),
  }))
}

/** Parallel great circles forming a soft band on the dome. */
export function computeMilkyWayBand(
  observer: Observer,
  date: Date,
  steps = 72,
): { az: number; el: number }[][] {
  const obs = toAstroObserver(observer)
  return [-8, -4, 0, 4, 8].map((b) =>
    sampleLatitude(obs, date, b, steps).map(({ az, el }) => ({ az, el: Math.max(0, el) })),
  )
}

/** Dense galactic mesh used to paint a filled band. */
export function computeMilkyWayMesh(
  observer: Observer,
  date: Date,
  steps = 180,
): MilkyWaySample[][] {
  const obs = toAstroObserver(observer)
  return MESH_LATITUDES_DEG.map((b) => sampleLatitude(obs, date, b, steps))
}

type Projected = { x: number; y: number; visible: boolean }
type ProjectFn = (az: number, el: number) => Projected

function fillForBand(intensity: number, warm: boolean): string {
  if (intensity > 0.55) return warm ? '#faf6ee' : '#eef2fa'
  if (intensity > 0.38) return warm ? '#e8dcc8' : '#d2dced'
  if (intensity > 0.22) return '#a8b4cc'
  if (intensity > 0.1) return '#5c6a82'
  return '#2a3344'
}

function altitudeFade(elDeg: number): number {
  if (elDeg <= 0) return 0
  if (elDeg >= 40) return 1
  return 0.18 + 0.82 * (elDeg / 40) ** 0.75
}

function edgeLen(a: Projected, b: Projected): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Filled band tiles. Skip tiles whose projected edges are too long (zenith / horizon tears). */
export function buildMilkyWayQuads(
  mesh: MilkyWaySample[][],
  project: ProjectFn,
  maxEdge = 42,
): MilkyWayQuad[] {
  const quads: MilkyWayQuad[] = []
  for (let row = 0; row < mesh.length - 1; row++) {
    const inner = mesh[row]
    const outer = mesh[row + 1]
    const n = Math.min(inner.length, outer.length)
    for (let i = 0; i < n - 1; i++) {
      const a = inner[i]
      const b = inner[i + 1]
      const c = outer[i + 1]
      const d = outer[i]
      const pa = project(a.az, a.el)
      const pb = project(b.az, b.el)
      const pc = project(c.az, c.el)
      const pd = project(d.az, d.el)
      if (!pa.visible || !pb.visible || !pc.visible || !pd.visible) continue
      if (
        edgeLen(pa, pb) > maxEdge ||
        edgeLen(pb, pc) > maxEdge ||
        edgeLen(pc, pd) > maxEdge ||
        edgeLen(pd, pa) > maxEdge
      ) {
        continue
      }
      const lMid = (a.l + b.l) / 2
      const bMid = (a.b + d.b) / 2
      const intensity = milkyWayIntensity(lMid, bMid)
      if (intensity < 0.025) continue
      const warm = Math.abs(lonDelta(lMid)) < 50
      const edgeFade = Math.max(0.32, 1 - Math.abs(bMid) / 19)
      const avgEl = (a.el + b.el + c.el + d.el) / 4
      const alt = altitudeFade(avgEl)
      const mottle = 0.84 + 0.16 * Math.sin(lMid * 0.41 + bMid * 1.9)
      const core = (0.11 + intensity * 0.44) * edgeFade * alt * mottle
      quads.push({
        points: `${pa.x},${pa.y} ${pb.x},${pb.y} ${pc.x},${pc.y} ${pd.x},${pd.y}`,
        fill: fillForBand(intensity, warm),
        opacity: Math.min(0.62, core),
        glowOpacity: intensity > 0.18 ? Math.min(0.38, core * (0.55 + intensity * 0.35)) : 0,
      })
    }
  }
  return quads
}

export function buildMilkyWayClouds(mesh: MilkyWaySample[][], project: ProjectFn): MilkyWayCloud[] {
  const equator = mesh.find((row) => row[0]?.b === 0) ?? mesh[Math.floor(mesh.length / 2)]
  if (!equator || equator.length < 3) return []
  const clouds: MilkyWayCloud[] = []
  for (const cloud of STAR_CLOUDS) {
    const sample = equator.reduce((best, pt) =>
      Math.abs(lonDelta(pt.l - cloud.l)) < Math.abs(lonDelta(best.l - cloud.l)) ? pt : best,
    )
    const next = equator[Math.min(equator.length - 1, equator.indexOf(sample) + 1)] ?? sample
    const pos = project(sample.az, sample.el)
    const ahead = project(next.az, next.el)
    if (!pos.visible) continue
    const dx = ahead.visible ? ahead.x - pos.x : 1
    const dy = ahead.visible ? ahead.y - pos.y : 0
    const rotateDeg = (Math.atan2(dy, dx) * 180) / Math.PI
    const atBulge = Math.abs(lonDelta(sample.l)) < 42
    const scale = Math.max(12, cloud.spanDeg * (atBulge ? 2.65 : 2.35))
    const intensity = milkyWayIntensity(sample.l, sample.b)
    clouds.push({
      x: pos.x,
      y: pos.y,
      rx: scale,
      ry: scale * (atBulge ? 0.48 : 0.38),
      rotateDeg,
      opacity: cloud.opacity * (0.75 + intensity * 0.55),
    })
  }
  return clouds
}

/** Split a horizon-wrapped polyline so SVG does not draw chords across the dome. */
export function projectSkyPolylineToSegments(
  polyline: { az: number; el: number }[],
  project: (az: number, el: number) => Projected,
): string[] {
  const segments: string[] = []
  let current: string[] = []

  for (const p of polyline) {
    const pos = project(p.az, p.el)
    if (!pos.visible) {
      if (current.length >= 2) segments.push(current.join(' '))
      current = []
      continue
    }
    current.push(`${pos.x},${pos.y}`)
  }
  if (current.length >= 2) segments.push(current.join(' '))
  return segments
}

export function milkyWayVisible(sunAltDeg: number, moonAltDeg: number, moonLitPct: number): boolean {
  if (sunAltDeg > -12) return false
  if (moonAltDeg > 25 && moonLitPct > 70) return false
  return true
}

export function moonAltitudeAndLit(
  observer: Observer,
  date: Date,
): { alt: number; litPct: number } {
  const obs = toAstroObserver(observer)
  const equ = Equator(Body.Moon, date, obs, true, true)
  const hor = Horizon(date, obs, equ.ra, equ.dec, 'normal')
  const ill = Illumination(Body.Moon, date)
  return { alt: hor.altitude, litPct: ill.phase_fraction * 100 }
}