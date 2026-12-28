import { useEffect, useRef, useState } from 'react'
import type { Observer, SkyTarget } from '../types'
import { isCatalogStale } from './catalogFreshness'
import { formatAzEl } from '../sky/project'
import { enrichSatelliteTarget, parseNoradMeta, type NoradMeta } from './satelliteFacts'
import SatelliteWorker from './satellite.worker?worker'

export type CatalogMeta = { fetchedAt: string; stale?: boolean }

export function useSatellites(
  observer: Observer | null,
  simTime: Date,
  live: boolean,
): {
  targets: SkyTarget[]
  catalogMeta: CatalogMeta | null
  catalogStale: boolean
  issPass: { line: string; peakTimeMs: number; peakElDeg: number } | null
} {
  const workerRef = useRef<Worker | null>(null)
  const noradMetaRef = useRef<Map<number, NoradMeta>>(new Map())
  const observerRef = useRef(observer)
  const tickMsRef = useRef(live ? Date.now() : simTime.getTime())
  const catalogReadyRef = useRef(false)
  const [targets, setTargets] = useState<SkyTarget[]>([])
  const [catalogMeta, setCatalogMeta] = useState<CatalogMeta | null>(null)
  const [issPass, setIssPass] = useState<{
    line: string
    peakTimeMs: number
    peakElDeg: number
  } | null>(null)
  const tickMs = live ? Date.now() : simTime.getTime()
  observerRef.current = observer
  tickMsRef.current = tickMs

  const postTick = () => {
    const currentObserver = observerRef.current
    if (!currentObserver || !workerRef.current || !catalogReadyRef.current) return
    workerRef.current.postMessage({
      type: 'tick',
      timeMs: tickMsRef.current,
      lat: currentObserver.lat,
      lon: currentObserver.lon,
      altKm: currentObserver.altM / 1000,
    })
  }

  useEffect(() => {
    catalogReadyRef.current = false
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
          const metaMap = new Map<number, NoradMeta>()
          for (const rec of data.records) {
            const parsed = parseNoradMeta(rec)
            const norad = Number(rec.NORAD_CAT_ID ?? rec.norad_cat_id)
            if (parsed && Number.isFinite(norad)) metaMap.set(norad, parsed)
          }
          noradMetaRef.current = metaMap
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
      if (msg.type === 'ready') {
        catalogReadyRef.current = true
        postTick()
        return
      }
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
          }) =>
            enrichSatelliteTarget(
              {
                id: `sat-${s.norad}`,
                kind: 'satellite' as const,
                label: s.name.trim(),
                azimuthDeg: s.azimuthDeg,
                elevationDeg: s.elevationDeg,
                satelliteLabeled: s.labeled,
                norad: s.norad,
                rangeKm: s.rangeKm,
                speedKmh: s.speedKmh,
              },
              noradMetaRef.current.get(s.norad),
              formatAzEl,
            ),
        )
        setTargets(sats)
      }
      if (msg.type === 'issPass' && 'peakTimeMs' in msg) {
        const t = new Date(msg.peakTimeMs)
        const timeStr = t.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        const line = `Next bright pass: ISS · ${timeStr} · Max ${msg.peakElDeg.toFixed(0)}°`
        setIssPass({
          line,
          peakTimeMs: msg.peakTimeMs,
          peakElDeg: msg.peakElDeg,
        })
      }
      if (msg.type === 'issPass' && 'none' in msg && catalogReadyRef.current) {
        setIssPass(null)
      }
    }

    return () => {
      worker.terminate()
      workerRef.current = null
      catalogReadyRef.current = false
    }
  }, [])

  useEffect(() => {
    postTick()
  }, [observer, tickMs])

  useEffect(() => {
    if (!live || !observer) return
    const id = window.setInterval(() => {
      tickMsRef.current = Date.now()
      postTick()
    }, 1000)
    return () => clearInterval(id)
  }, [live, observer])

  const catalogStale =
    catalogMeta?.stale === true ||
    (catalogMeta?.fetchedAt != null && catalogMeta.fetchedAt !== ''
      ? isCatalogStale(catalogMeta.fetchedAt)
      : true)

  return { targets, catalogMeta, catalogStale, issPass }
}