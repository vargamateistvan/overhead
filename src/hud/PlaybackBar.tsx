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
        <div className="flex items-start gap-2 sm:gap-2.5">
          <div className="playback-transport" role="group" aria-label="Live or paused time">
            <button
              type="button"
              className={`playback-transport-btn ${live ? 'playback-transport-btn-active' : ''}`}
              aria-pressed={live}
              onClick={onResumeLive}
            >
              <span
                className={`playback-live-dot ${live ? 'playback-live-dot-on' : ''}`}
                aria-hidden="true"
              />
              Live
            </button>
            <button
              type="button"
              className={`playback-transport-btn ${!live ? 'playback-transport-btn-active' : ''}`}
              aria-pressed={!live}
              onClick={() => {
                if (live) onLiveToggle()
              }}
              disabled={!live}
            >
              Pause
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