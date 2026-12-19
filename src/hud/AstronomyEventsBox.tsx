import {
  type AstronomyEvent,
  eventKindAccent,
  formatAstronomyEventWhen,
  upcomingAstronomyEvents,
} from '../data/astronomyEvents'

type Props = {
  hidden: boolean
  suppressed?: boolean
  embedded?: boolean
  nowMs?: number
  onSelectEvent?: (event: AstronomyEvent) => void
}

export function AstronomyEventsBox({
  hidden,
  suppressed = false,
  embedded = false,
  nowMs = Date.now(),
  onSelectEvent,
}: Props) {
  if (hidden || suppressed) return null

  const events = upcomingAstronomyEvents(nowMs, 6)
  if (events.length === 0) return null

  const shellClass = embedded
    ? 'astronomy-events-embedded pointer-events-auto hud-station flex w-full min-h-[10.5rem] max-h-[14.5rem] flex-col gap-1 p-1.5'
    : 'pointer-events-auto hud-station absolute z-20 hidden lg:flex w-[14.5rem] max-h-[min(42vh,22rem)] flex-col gap-1.5 p-2 left-[max(0.5rem,env(safe-area-inset-left,0px))] top-1/2 -translate-y-1/2'

  return (
    <section aria-label="Upcoming astronomy events" className={shellClass}>
      <p className="hud-kicker">Upcoming sky events</p>
      <ul className="glass-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain">
        {events.map((ev) => {
          const clickable = Boolean(onSelectEvent)
          const when = formatAstronomyEventWhen(ev.at, nowMs)
          const body = (
            <>
              <span
                className={`font-mono text-[10px] leading-tight font-medium tabular-nums ${eventKindAccent(ev.kind)}`}
              >
                {ev.title}
              </span>
              <span className="font-mono text-[9px] leading-tight text-dark-on-surface-variant tabular-nums">
                {when}
                {ev.detail ? ` · ${ev.detail}` : ''}
              </span>
            </>
          )
          return (
            <li key={ev.id}>
              {clickable ? (
                <button
                  type="button"
                  className="glass-inset w-full px-1.5 py-1 text-left transition-colors hover:bg-white/[0.06]"
                  onClick={() => onSelectEvent?.(ev)}
                >
                  {body}
                </button>
              ) : (
                <div className="glass-inset px-1.5 py-1">{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}