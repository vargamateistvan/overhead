import {
  ecfToLookAngles,
  eciToEcf,
  gstime,
  json2satrec,
  propagate,
  type SatRec,
} from 'satellite.js'

const ISS_NORAD = 25544

type OmmRecord = Record<string, unknown>

type SatEntry = { norad: number; name: string; satrec: SatRec }

type WorkerIn =
  | { type: 'init'; records: OmmRecord[]; labeledNorads?: number[] }
  | { type: 'tick'; timeMs: number; lat: number; lon: number; altKm: number }

type SatOut = {
  norad: number
  name: string
  azimuthDeg: number
  elevationDeg: number
  rangeKm: number
  speedKmh: number
  labeled: boolean
}

type WorkerOut =
  | { type: 'ready'; count: number }
  | { type: 'sats'; timeMs: number; satellites: SatOut[] }
  | { type: 'issPass'; peakTimeMs: number; peakElDeg: number; peakAzDeg: number } | { type: 'issPass'; none: true }

let satellites: SatEntry[] = []
let labeledNorad = new Set<number>()
/** When false (legacy catalog), every above-horizon sat keeps a dome label. */
let hasExplicitLabelList = false

self.onmessage = (ev: MessageEvent<WorkerIn>) => {
  const msg = ev.data
  if (msg.type === 'init') {
    satellites = []
    hasExplicitLabelList = msg.labeledNorads !== undefined
    labeledNorad = new Set(msg.labeledNorads ?? [])
    for (const rec of msg.records) {
      const norad = Number(rec.NORAD_CAT_ID)
      if (!Number.isFinite(norad)) continue
      try {
        const satrec = json2satrec(rec as Parameters<typeof json2satrec>[0])
        const name = String(rec.OBJECT_NAME ?? norad)
        satellites.push({ norad, name, satrec })
      } catch {
        // skip bad elements
      }
    }
    postMessage({ type: 'ready', count: satellites.length } satisfies WorkerOut)
    return
  }

  if (msg.type === 'tick') {
    const date = new Date(msg.timeMs)
    const observerGd = {
      longitude: (msg.lon * Math.PI) / 180,
      latitude: (msg.lat * Math.PI) / 180,
      height: msg.altKm,
    }
    const out: SatOut[] = []
    const gmst = gstime(date)

    for (const sat of satellites) {
      const pv = propagate(sat.satrec, date)
      if (!pv || !pv.position) continue
      const positionEcf = eciToEcf(pv.position, gmst)
      const look = ecfToLookAngles(observerGd, positionEcf)
      const elDeg = (look.elevation * 180) / Math.PI
      if (elDeg <= 0) continue
      const azDeg = ((look.azimuth * 180) / Math.PI + 360) % 360
      const rangeKm = look.rangeSat
      let speedKmh = 0
      if (pv.velocity) {
        const v = pv.velocity
        speedKmh = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) * 3.6
      }
      out.push({
        norad: sat.norad,
        name: sat.name,
        azimuthDeg: azDeg,
        elevationDeg: elDeg,
        rangeKm,
        speedKmh,
        labeled: !hasExplicitLabelList || labeledNorad.has(sat.norad),
      })
    }

    postMessage({ type: 'sats', timeMs: msg.timeMs, satellites: out } satisfies WorkerOut)

    const issPass = findIssPass(msg.timeMs, msg.lat, msg.lon, msg.altKm)
    postMessage(issPass)
  }
}

function findIssPass(startMs: number, lat: number, lon: number, altKm: number): WorkerOut {
  const iss = satellites.find((s) => s.norad === ISS_NORAD)
  if (!iss) return { type: 'issPass', none: true }

  const horizonMs = 12 * 60 * 60 * 1000
  const stepMs = 30_000
  let peakEl = -1
  let peakTime = startMs
  let peakAz = 0
  const observerGd = {
    longitude: (lon * Math.PI) / 180,
    latitude: (lat * Math.PI) / 180,
    height: altKm,
  }

  for (let t = startMs; t <= startMs + horizonMs; t += stepMs) {
    const date = new Date(t)
    const gmst = gstime(date)
    const pv = propagate(iss.satrec, date)
    if (!pv?.position) continue
    const positionEcf = eciToEcf(pv.position, gmst)
    const look = ecfToLookAngles(observerGd, positionEcf)
    const elDeg = (look.elevation * 180) / Math.PI
    if (elDeg > peakEl) {
      peakEl = elDeg
      peakTime = t
      peakAz = ((look.azimuth * 180) / Math.PI + 360) % 360
    }
  }

  if (peakEl < 10) return { type: 'issPass', none: true }
  return { type: 'issPass', peakTimeMs: peakTime, peakElDeg: peakEl, peakAzDeg: peakAz }
}