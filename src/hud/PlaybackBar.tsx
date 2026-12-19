import type { Observer } from '../types'
import { TimeScrubber } from './TimeScrubber'

type Props = {
  hidden: boolean
  live: boolean
  simTime: Date
  observer: Observer | null
  windowStartMs: number
  windowEndMs: number
  onSimTime: (time: Date) => void
  onResumeLive: () => void
  onLiveToggle: () => void
}

export function PlaybackBar({
  hidden,
  live,
  simTime,
  observer,
  windowStartMs,
  windowEndMs,
  onSimTime,
  onResumeLive,
  onLiveToggle,
}: Props) {
  if (hidden || !observer) return null

  return (
    <div className="playback-dock" aria-label="Time playback">
      <article className="playback-bar">
        <div className="playback-bar-layout flex flex-col gap-1 max-sm:flex-row max-sm:items-center sm:flex-row sm:items-start sm:gap-2.5">
          <div
            className="playback-transport max-sm:flex-row max-sm:gap-1"
            role="group"
            aria-label="Live or paused time"
          >
            <button
              type="button"
              className={`playback-transport-btn ${live ? 'playback-transport-btn-active' : ''}`}
              aria-pressed={live}
              aria-label="Resume live time"
              title="Live"
              onClick={onResumeLive}
            >
              <span className="material-symbols-outlined text-[14px] leading-none" aria-hidden="true">
                update
              </span>
              {live ? (
                <span className="playback-live-dot playback-live-dot-on" aria-hidden="true" />
              ) : null}
            </button>
            <button
              type="button"
              className={`playback-transport-btn ${!live ? 'playback-transport-btn-active' : ''}`}
              aria-pressed={!live}
              aria-label="Pause simulation"
              title="Pause"
              onClick={() => {
                if (live) onLiveToggle()
              }}
              disabled={!live}
            >
              <span className="material-symbols-outlined text-[14px] leading-none" aria-hidden="true">
                pause
              </span>
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <TimeScrubber
              live={live}
              simTime={simTime}
              observer={observer}
              windowStartMs={windowStartMs}
              windowEndMs={windowEndMs}
              onSimTime={onSimTime}
              onResumeLive={onResumeLive}
              hideLiveStep
            />
          </div>
        </div>
      </article>
    </div>
  )
}