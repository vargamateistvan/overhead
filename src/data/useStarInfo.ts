import { useEffect, useRef, useState } from 'react'
import { proxyUrl } from './proxyBase'

export type StarCatalogInfo = {
  mainId?: string
  objectType?: string
  spectralType?: string
  magnitude?: number
  parallaxMas?: number
  distanceLy?: number
}

type Status = 'idle' | 'loading' | 'ready' | 'error'

const memoryCache = new Map<number, StarCatalogInfo>()

function toDetailRows(info: StarCatalogInfo): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = []
  if (info.mainId) rows.push({ label: 'SIMBAD', value: info.mainId })
  if (info.objectType) rows.push({ label: 'Type', value: info.objectType })
  if (info.spectralType) rows.push({ label: 'Spectrum', value: info.spectralType })
  if (info.magnitude != null) rows.push({ label: 'V mag', value: info.magnitude.toFixed(2) })
  if (info.distanceLy != null) rows.push({ label: 'Distance', value: `${info.distanceLy} ly` })
  else if (info.parallaxMas != null) rows.push({ label: 'Parallax', value: `${info.parallaxMas} mas` })
  return rows
}

export function useStarInfo(hip: number | null | undefined) {
  const [status, setStatus] = useState<Status>('idle')
  const [details, setDetails] = useState<{ label: string; value: string }[]>([])
  const reqId = useRef(0)

  useEffect(() => {
    if (hip == null) {
      setStatus('idle')
      setDetails([])
      return
    }

    const cached = memoryCache.get(hip)
    if (cached) {
      setStatus('ready')
      setDetails(toDetailRows(cached))
      return
    }

    const url = proxyUrl('/star-info', { hip: String(hip) })
    if (!url) {
      setStatus('error')
      setDetails([])
      return
    }

    const id = ++reqId.current
    setStatus('loading')
    setDetails([])

    void fetch(url)
      .then(async (res) => {
        if (id !== reqId.current) return
        if (!res.ok) {
          setStatus('error')
          return
        }
        const data = (await res.json()) as StarCatalogInfo
        memoryCache.set(hip, data)
        setDetails(toDetailRows(data))
        setStatus('ready')
      })
      .catch(() => {
        if (id !== reqId.current) return
        setStatus('error')
      })
  }, [hip])

  return { status, catalogDetails: details }
}