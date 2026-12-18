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
  windowStartMs: number
  windowEndMs: number
  onSimTime: (time: Date) => void
  onResumeLive: () => void
}

const STEPS: { label: string; deltaMs: number }[] = [
  { label: '−1d', deltaMs: -MS_PER_DAY },
  { label: '−1h', deltaMs: -MS_PER_HOUR },
  { label: '−15m', deltaMs: -15 * MS_PER_MINUTE },
  { label: '+15m', deltaMs: 15 * MS_PER_MINUTE },
  { label: '+1h', deltaMs: MS_PER_HOUR },
  { label: '+1d', deltaMs: MS_PER_DAY },
]

export function TimeScrubber({
  live,
  simTime,
  windowStartMs,
  windowEndMs,
  onSimTime,
  onResumeLive,
}: Props) {
  const nowMs = Date.now()
  const simMs = live ? nowMs : simTime.getTime()
  const offsetLabel = live ? 'live' : formatOffsetFromNow(simMs, nowMs)

  const applyMs = (ms: number) => {
    onSimTime(new Date(ms))
  }

  const shift = (deltaMs: number) => {
    applyMs(simMs + deltaMs)
  }

  return (
    <section className="flex flex-col gap-1.5" aria-label="Simulation time">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <p className="hud-kicker">Time</p>
        <span className="font-mono text-[9px] tabular-nums text-dark-on-surface-variant truncate">
          {offsetLabel}
        </span>
      </div>

      <input
        type="range"
        className="hud-time-range"
        min={windowStartMs}
        max={windowEndMs}
        step={MS_PER_MINUTE}
        value={simMs}
        aria-label="Scrub simulation time"
        onChange={(e) => applyMs(Number(e.target.value))}
      />

      <div
        className={`gap-1 ${
          live ? 'hidden sm:flex sm:flex-nowrap' : 'flex flex-wrap sm:flex-nowrap'
        }`}
      >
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
        {live ? (
          <button type="button" className="hud-time-step hud-time-step-active" disabled>
            Live
          </button>
        ) : (
          <button type="button" className="hud-time-step hud-time-step-active" onClick={onResumeLive}>
            Live
          </button>
        )}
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