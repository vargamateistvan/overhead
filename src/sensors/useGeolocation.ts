import { useCallback, useEffect, useState } from 'react'
import type { Observer, PlaceInfo } from '../types'

const STORAGE_KEY = 'overhead.observer'

type Saved = { lat: number; lon: number; label: string }

export function useGeolocation() {
  const [observer, setObserver] = useState<Observer | null>(null)
  const [place, setPlace] = useState<PlaceInfo>({ label: 'Locating…' })
  const [error, setError] = useState<string | null>(null)
  const [hasDeviceLocation, setHasDeviceLocation] = useState(false)
  const [locationPinned, setLocationPinned] = useState(false)

  const reverseGeocode = useCallback(async (lat: number, lon: number) => {
    try {
      const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client')
      url.searchParams.set('latitude', String(lat))
      url.searchParams.set('longitude', String(lon))
      url.searchParams.set('localityLanguage', 'en')
      const res = await fetch(url.toString())
      const data = (await res.json()) as {
        city?: string
        locality?: string
        principalSubdivision?: string
      }
      const city = data.city || data.locality
      const region = data.principalSubdivision
      const label = city && region ? `${city}, ${region}` : city ?? region ?? 'Your location'
      setPlace({ label })
    } catch {
      setPlace({ label: 'Your location' })
    }
  }, [])

  const apply = useCallback(
    (lat: number, lon: number, label?: string, pin = false) => {
      const obs: Observer = { lat, lon, altM: 0 }
      setObserver(obs)
      if (label) setPlace({ label })
      if (pin) setLocationPinned(true)
      void reverseGeocode(lat, lon)
    },
    [reverseGeocode],
  )

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as Saved
        apply(saved.lat, saved.lon, saved.label)
      }
    } catch {
      // ignore
    }
  }, [apply])

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation unavailable')
      return
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, altitude } = pos.coords
        setHasDeviceLocation(true)
        if (locationPinned) return
        setObserver({
          lat: latitude,
          lon: longitude,
          altM: altitude ?? 0,
        })
        setError(null)
        void reverseGeocode(latitude, longitude)
      },
      () => {
        setError((prev) => prev ?? 'Location denied — search or enter coordinates')
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 },
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [reverseGeocode, locationPinned])

  useEffect(() => {
    if (!observer) return
    const saved: Saved = { lat: observer.lat, lon: observer.lon, label: place.label }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  }, [observer, place.label])

  const searchPlace = useCallback(
    async (query: string) => {
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
      url.searchParams.set('name', query)
      url.searchParams.set('count', '1')
      url.searchParams.set('language', 'en')
      url.searchParams.set('format', 'json')
      const res = await fetch(url.toString())
      const data = (await res.json()) as {
        results?: { latitude: number; longitude: number; name: string; country?: string }[]
      }
      const hit = data.results?.[0]
      if (!hit) {
        setError('No place found')
        return false
      }
      const label = hit.country ? `${hit.name}, ${hit.country}` : hit.name
      apply(hit.latitude, hit.longitude, label, true)
      setError(null)
      return true
    },
    [apply],
  )

  const setManual = useCallback(
    (lat: number, lon: number) => {
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        setError('Invalid coordinates')
        return
      }
      apply(lat, lon, 'Custom fix', true)
      setError(null)
    },
    [apply],
  )

  const resumeDeviceLocation = useCallback(() => {
    if (!navigator.geolocation) return
    setLocationPinned(false)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, altitude } = pos.coords
        setHasDeviceLocation(true)
        setObserver({
          lat: latitude,
          lon: longitude,
          altM: altitude ?? 0,
        })
        setError(null)
        void reverseGeocode(latitude, longitude)
      },
      () => setError('Could not refresh GPS fix'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    )
  }, [reverseGeocode])

  const usingDeviceLocation = hasDeviceLocation && !locationPinned

  return {
    observer,
    place,
    error,
    hasDeviceLocation,
    usingDeviceLocation,
    locationPinned,
    searchPlace,
    setManual,
    resumeDeviceLocation,
  }
}