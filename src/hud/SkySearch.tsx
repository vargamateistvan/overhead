import { useEffect, useId, useRef, useState } from 'react'
import type { SkyTarget } from '../types'
import { searchSkyTargets } from './searchSkyTargets'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  targets: SkyTarget[]
  onSelect: (id: string) => void
}

export function SkySearch({ open, onOpenChange, targets, onSelect }: Props) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)

  const results = searchSkyTargets(targets, query)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setHighlight(0)
      return
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    setHighlight(0)
  }, [query])

  if (!open) return null

  const pick = (id: string) => {
    onSelect(id)
    onOpenChange(false)
  }

  return (
    <div
      className="sky-search-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Search sky objects"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="font-headline text-[12px] font-semibold text-dark-on-surface">
          Search sky
        </p>
        <button
          type="button"
          className="hud-toolbar-btn hud-toolbar-btn-icon shrink-0"
          aria-label="Close search"
          onClick={() => onOpenChange(false)}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>
      <label className="hud-kicker" htmlFor={`${listId}-input`}>
        Object, planet, constellation, or flight
      </label>
      <input
        ref={inputRef}
        id={`${listId}-input`}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. Mars, Orion, ISS"
        className="hud-field w-full mt-1"
        autoComplete="off"
        role="combobox"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={
          results.length > 0 ? `${listId}-opt-${highlight}` : undefined
        }
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            onOpenChange(false)
            return
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlight((i) => (results.length ? (i + 1) % results.length : 0))
            return
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlight((i) =>
              results.length ? (i - 1 + results.length) % results.length : 0,
            )
            return
          }
          if (e.key === 'Enter' && results.length > 0) {
            e.preventDefault()
            pick(results[highlight]!.id)
          }
        }}
      />
      <ul
        id={listId}
        role="listbox"
        className="sky-search-results mt-1.5 max-h-[min(14rem,40dvh)] overflow-y-auto"
      >
        {query.trim() && results.length === 0 ? (
          <li className="px-2 py-2 text-[10px] text-dark-on-surface-variant">No matches</li>
        ) : null}
        {results.map((t, i) => (
          <li key={t.id} role="presentation">
            <button
              type="button"
              id={`${listId}-opt-${i}`}
              role="option"
              aria-selected={i === highlight}
              className={`sky-search-option w-full text-left ${i === highlight ? 'sky-search-option-active' : ''}`}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => pick(t.id)}
            >
              <span className="sky-search-option-label">{t.label}</span>
              <span className="sky-search-option-meta">
                {skyKindLabel(t.kind)}
                {t.elevationDeg > 0 ? ` · ${Math.round(t.elevationDeg)}° up` : ' · below horizon'}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[9px] text-dark-on-surface-variant">
        ↑↓ navigate · Enter select · / to open · Esc close
      </p>
    </div>
  )
}

function skyKindLabel(kind: SkyTarget['kind']): string {
  switch (kind) {
    case 'star':
      return 'Star'
    case 'planet':
      return 'Planet'
    case 'moon':
      return 'Moon'
    case 'sun':
      return 'Sun'
    case 'constellation':
      return 'Constellation'
    case 'satellite':
      return 'Satellite'
    case 'aircraft':
      return 'Aircraft'
    case 'meteor':
      return 'Meteor shower'
    case 'comet':
      return 'Comet'
    default:
      return kind
  }
}