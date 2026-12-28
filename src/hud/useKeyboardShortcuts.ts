import { useEffect } from 'react'
import type { AppLayers, LayerKey } from '../types'

type Handlers = {
  onLiveToggle: () => void
  onHudToggle: () => void
  onNightVisionToggle: () => void
  onLayerToggle: (key: LayerKey) => void
  onClearSelection: () => void
  onShowShortcuts: () => void
  onSkySearchToggle: () => void
}

const LAYER_KEYS: { digit: string; layer: LayerKey }[] = [
  { digit: '1', layer: 'aircraft' },
  { digit: '2', layer: 'stars' },
  { digit: '3', layer: 'constellations' },
  { digit: '4', layer: 'planets' },
  { digit: '5', layer: 'satellites' },
  { digit: '6', layer: 'milkyWay' },
  { digit: '7', layer: 'meteors' },
  { digit: '8', layer: 'comets' },
]

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

export function useKeyboardShortcuts(handlers: Handlers, layers: AppLayers) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key

      if (key === 'l') {
        e.preventDefault()
        handlers.onLiveToggle()
        return
      }
      if (key === 'h') {
        e.preventDefault()
        handlers.onHudToggle()
        return
      }
      if (key === 'n') {
        e.preventDefault()
        handlers.onNightVisionToggle()
        return
      }
      if (key === ' ') {
        e.preventDefault()
        handlers.onLiveToggle()
        return
      }
      if (key === '/') {
        e.preventDefault()
        handlers.onSkySearchToggle()
        return
      }
      if (key === 'Escape') {
        handlers.onClearSelection()
        return
      }
      if (key === '?') {
        handlers.onShowShortcuts()
        return
      }
      const layerHit = LAYER_KEYS.find((x) => x.digit === key)
      if (layerHit) {
        e.preventDefault()
        handlers.onLayerToggle(layerHit.layer)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handlers, layers])
}

export const KEYBOARD_SHORTCUTS_TEXT =
  'L live/pause · H HUD · N night vision · Space pause · 1–8 layers · / search · Esc clear · ? help'