import { useEffect, useRef, useState } from 'react'
import type { Observer, SkyTarget } from '../types'
import { isCatalogStale } from './catalogFreshness'
import { formatAzEl } from '../sky/project'
import SatelliteWorker from './satellite.worker?worker'

const ISS_NORAD = 25544

export type CatalogMeta = { fetchedAt: string; stale?: boolean }

export function useSatellites(
  observer: Observer | null,
  simTime: Date,
  live: boolean,
): {
  targets: SkyTarget[]
  catalogMeta: CatalogMeta | null
  catalogStale: boolean
  issPassLine: string | null
} {
  const workerRef = useRef<Worker | null>(null)
  const [targets, setTargets] = useState<SkyTarget[]>([])
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null)
  const [issPassLine, setIssPassLine] = useState<string | null>(null)
  const tickMs = live ? Date.now() : simTime.getTime()

  useEffect(() => {
    const worker = new SatelliteWorker()
    workerRef.current = worker

    const base = import.meta.env.BASE_URL
    void fetch(`${base}catalog/omm.json`)
      .then((r) => r.json())
      .then(
        (data: {
          fetchedAt: string
          records: Record<string, unknown>[]
          labeledNorads?: number[]
        }) => {
          setCatalogMeta({ fetchedAt: data.fetchedAt })
          worker.postMessage({
            type: 'init',
            records: data.records,
            labeledNorads: data.labeledNorads,
          })
        },
      )
      .catch(() => {
        setCatalogMeta({ fetchedAt: '', stale: true })
      })

    worker.onmessage = (ev: MessageEvent) => {
      const msg = ev.data
      if (msg.type === 'sats') {
        const sats: SkyTarget[] = msg.satellites.map(
          (s: {
            norad: number
            name: string
            azimuthDeg: number
            elevationDeg: number
            rangeKm: number
            speedKmh: number
            labeled: boolean
          }) => {
            const name = s.name.trim()
            const isStarlink = /starlink/i.test(name)
            return {
            id: `sat-${s.norad}`,
            kind: 'satellite' as const,
            label: name,
            azimuthDeg: s.azimuthDeg,
            elevationDeg: s.elevationDeg,
            badge: `${Math.round(s.rangeKm)} km`,
            subtitle:
              s.norad === ISS_NORAD
                ? 'Low Earth Orbit · Crewed station'
                : isStarlink
                  ? 'Starlink · LEO'
                  : 'Satellite · LEO',
            satelliteLabeled: s.labeled,
            m1Label: 'Orbital speed',
            m1Val: `${Math.round(s.speedKmh).toLocaleString()} km/h`,
            m2Label: 'Azimuth / El',
            m2Val: formatAzEl(s.azimuthDeg, s.elevationDeg),
            note: `NORAD ${s.norad}`,
          }
          },
        )
        setTargets(sats)
      }
      if (msg.type === 'issPass' && 'peakTimeMs' in msg) {
        const t = new Date(msg.peakTimeMs)
        const timeStr = t.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        setIssPassLine(`Next bright pass: ISS · ${timeStr} · Max ${msg.peakElDeg.toFixed(0)}°`)
      }
      if (msg.type === 'issPass' && 'none' in msg) {
        setIssPassLine(null)
      }
    }

    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!observer || !workerRef.current) return
    workerRef.current.postMessage({
      type: 'tick',
      timeMs: tickMs,
      lat: observer.lat,
      lon: observer.lon,
      altKm: observer.altM / 1000,
    })
  }, [observer, tickMs])

  useEffect(() => {
    if (!live || !observer) return
    const id = window.setInterval(() => {
      workerRef.current?.postMessage({
        type: 'tick',
        timeMs: Date.now(),
        lat: observer.lat,
        lon: observer.lon,
        altKm: observer.altM / 1000,
      })
    }, 1000)
    return () => clearInterval(id)
  }, [live, observer])

  const catalogStale =
    catalogMeta?.stale === true ||
    (catalogMeta?.fetchedAt != null && catalogMeta.fetchedAt !== ''
      ? isCatalogStale(catalogMeta.fetchedAt)
      : true)

  return { targets, catalogMeta, catalogStale, issPassLine }
}