import { useEffect, useState } from 'react'
import type { CometRecord } from './comets'

export function useCometCatalog() {
  const [comets, setComets] = useState<CometRecord[]>([])

  useEffect(() => {
    const base = import.meta.env.BASE_URL
    void fetch(`${base}catalog/comets.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { comets?: CometRecord[] } | null) => {
        if (data?.comets && Array.isArray(data.comets)) setComets(data.comets)
      })
      .catch(() => {
        setComets([])
      })
  }, [])

  return comets
}