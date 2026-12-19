import { useMemo } from 'react'
import type { Observer } from '../types'
import {
  classifySunPhase,
  computeTwilightBands,
  computeTwilightEvents,
  sunAltitudeDeg,
  sunPhaseLabel,
  twilightBandClass,
  type TwilightEvent,
} from '../data/twilight'
import {
  formatOffsetFromNow,
  fromDatetimeLocalValue,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  toDatetimeLocalValue,
} from './timeScrub'

type Props = {
  live: boolean
  simTime: Date
  observer: Observer | null
  windowStartMs: number
  windowEndMs: number
  onSimTime: (time: Date) => void
  onResumeLive: () => void
  hideLiveStep?: boolean
}

const STEPS: { label: string; deltaMs: number }[] = [
  { label: '−1d', deltaMs: -MS_PER_DAY },
  { label: '−1h', deltaMs: -MS_PER_HOUR },
  { label: '−15m', deltaMs: -15 * MS_PER_MINUTE },
  { label: '+15m', deltaMs: 15 * MS_PER_MINUTE },
  { label: '+1h', deltaMs: MS_PER_HOUR },
  { label: '+1d', deltaMs: MS_PER_DAY },
]

function eventMarkerClass(kind: TwilightEvent['kind']): string {
  if (kind === 'sunrise' || kind === 'sunset') return 'twilight-tick-sun'
  if (kind.startsWith('civil')) return 'twilight-tick-civil'
  if (kind.startsWith('nautical')) return 'twilight-tick-nautical'
  return 'twilight-tick-astro'
}

export function TimeScrubber({
  live,
  simTime,
  observer,
  windowStartMs,
  windowEndMs,
  onSimTime,
  onResumeLive,
  hideLiveStep = false,
}: Props) {
  const nowMs = Date.now()
  const simMs = live ? nowMs : simTime.getTime()
  const offsetLabel = live ? 'live' : formatOffsetFromNow(simMs, nowMs)

  const events = useMemo(() => {
    if (!observer) return []
    return computeTwilightEvents(observer, windowStartMs, windowEndMs)
  }, [observer, windowStartMs, windowEndMs])

  const bands = useMemo(() => {
    if (!observer) return []
    return computeTwilightBands(observer, windowStartMs, windowEndMs)
  }, [observer, windowStartMs, windowEndMs])

  const phaseCaption = useMemo(() => {
    if (!observer) return null
    const alt = sunAltitudeDeg(observer, new Date(simMs))
    return sunPhaseLabel(classifySunPhase(alt))
  }, [observer, simMs])

  const applyMs = (ms: number) => {
    onSimTime(new Date(ms))
  }

  const shift = (deltaMs: number) => {
    applyMs(simMs + deltaMs)
  }

  const span = windowEndMs - windowStartMs
  const pct = (ms: number) =>
    span <= 0 ? 0 : Math.min(100, Math.max(0, ((ms - windowStartMs) / span) * 100))

  return (
    <section className="playback-time-scrub flex flex-col gap-1.5 sm:gap-1.5" aria-label="Simulation time">
      <div className="playback-time-meta flex items-center justify-between gap-2 min-w-0">
        <p className="hud-kicker">Time</p>
        <span className="font-mono text-[9px] tabular-nums text-dark-on-surface-variant truncate">
          {offsetLabel}
          {phaseCaption && !live ? ` · ${phaseCaption}` : null}
        </span>
      </div>

      <div className="relative h-3 flex items-center">
        {bands.length > 0 ? (
          <div
            className="pointer-events-none absolute inset-x-0 h-2 rounded-full overflow-hidden flex"
            aria-hidden="true"
          >
            {bands.map((b) => (
              <div
                key={`${b.startMs}-${b.phase}`}
                className={`h-full ${twilightBandClass(b.phase)}`}
                style={{ width: `${pct(b.endMs) - pct(b.startMs)}%` }}
              />
            ))}
          </div>
        ) : null}
        <input
          type="range"
          className="hud-time-range relative z-10"
          min={windowStartMs}
          max={windowEndMs}
          step={MS_PER_MINUTE}
          value={simMs}
          aria-label="Scrub simulation time"
          onChange={(e) => applyMs(Number(e.target.value))}
        />
        {events.map((ev) => (
          <button
            key={`${ev.kind}-${ev.ms}`}
            type="button"
            className={`twilight-tick ${eventMarkerClass(ev.kind)}`}
            style={{ left: `${pct(ev.ms)}%` }}
            title={ev.label}
            aria-label={ev.label}
            onClick={() => applyMs(ev.ms)}
          />
        ))}
      </div>

      <div className="playback-time-steps flex flex-wrap gap-1 sm:flex-nowrap">
        {STEPS.map((s) => (
          <button
            key={s.label}
            type="button"
            className="hud-time-step"
            onClick={() => shift(s.deltaMs)}
          >
            {s.label}
          </button>
        ))}
        {!hideLiveStep ? (
          live ? (
            <button type="button" className="hud-time-step hud-time-step-active" disabled>
              Live
            </button>
          ) : (
            <button type="button" className="hud-time-step hud-time-step-active" onClick={onResumeLive}>
              Live
            </button>
          )
        ) : null}
      </div>

      <input
        type="datetime-local"
        className="hud-field hidden w-full min-w-0 sm:block"
        value={toDatetimeLocalValue(live ? new Date(nowMs) : simTime)}
        disabled={live}
        onChange={(e) => {
          const next = fromDatetimeLocalValue(e.target.value)
          if (next) applyMs(next.getTime())
        }}
      />
    </section>
  )
}