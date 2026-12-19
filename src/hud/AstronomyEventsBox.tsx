import {
  type AstronomyEvent,
  type IssPassPreview,
  eventKindAccent,
  formatAstronomyEventWhen,
  upcomingAstronomyEvents,
} from '../data/astronomyEvents'

type Props = {
  hidden: boolean
  suppressed?: boolean
  embedded?: boolean
  nowMs?: number
  maxItems?: number
  issPass?: IssPassPreview | null
  mobileToggle?: boolean
  mobileExpanded?: boolean
  onMobileExpandedChange?: (expanded: boolean) => void
  onSelectEvent?: (event: AstronomyEvent) => void
}

export function AstronomyEventsBox({
  hidden,
  suppressed = false,
  embedded = false,
  nowMs = Date.now(),
  maxItems = 6,
  issPass = null,
  mobileToggle = false,
  mobileExpanded = true,
  onMobileExpandedChange,
  onSelectEvent,
}: Props) {
  if (hidden || suppressed) return null

  const events = upcomingAstronomyEvents(nowMs, maxItems, issPass)
  if (events.length === 0) return null

  const mobileCollapsed = mobileToggle && !mobileExpanded

  const shellClass = embedded
    ? `astronomy-events-embedded pointer-events-auto hud-station flex w-full min-h-0 flex-col gap-0.5 p-1.5 max-sm:max-h-none max-sm:gap-1 max-sm:overflow-hidden max-sm:p-1 sm:min-h-[9rem] sm:max-h-[12rem] sm:gap-1 ${
        mobileCollapsed ? 'max-sm:flex-none' : 'max-sm:flex-1'
      }`
    : 'pointer-events-auto hud-station absolute z-20 hidden lg:flex w-[12.5rem] max-h-[min(42vh,22rem)] flex-col gap-1.5 p-2 left-[max(0.5rem,env(safe-area-inset-left,0px))] top-1/2 -translate-y-1/2'

  const toggle = mobileToggle ? (
    <button
      type="button"
      className="astronomy-events-mobile-toggle flex w-full items-center justify-between gap-1 rounded-sm py-0.5 text-left transition-colors hover:bg-white/[0.05]"
      aria-expanded={mobileExpanded}
      onClick={() => onMobileExpandedChange?.(!mobileExpanded)}
    >
      <span className="hud-kicker">Upcoming sky events</span>
      <span
        className={`material-symbols-outlined text-[14px] leading-none text-dark-on-surface-variant transition-transform ${
          mobileExpanded ? 'rotate-180' : ''
        }`}
        aria-hidden="true"
      >
        expand_more
      </span>
    </button>
  ) : (
    <p className="hud-kicker">Upcoming sky events</p>
  )

  return (
    <section
      aria-label="Upcoming astronomy events"
      className={shellClass}
      data-mobile-collapsed={mobileCollapsed ? 'true' : undefined}
    >
      {toggle}
      {!mobileCollapsed ? (
      <ul className="astronomy-events-list glass-scroll flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-y-contain max-sm:gap-1">
        {events.map((ev) => {
          const clickable = Boolean(onSelectEvent)
          const when = formatAstronomyEventWhen(ev.at, nowMs)
          const body = (
            <>
              <span
                className={`font-mono text-[10px] leading-snug font-semibold tabular-nums max-sm:text-[11px] ${eventKindAccent(ev.kind)}`}
              >
                {ev.title}
              </span>
              <span className="font-mono text-[9px] leading-snug text-dark-on-surface-variant tabular-nums max-sm:text-[10px] max-sm:line-clamp-2">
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
                  className="glass-inset w-full px-1.5 py-1 text-left transition-colors hover:bg-white/[0.06] max-sm:px-1.5 max-sm:py-1"
                  onClick={() => onSelectEvent?.(ev)}
                >
                  {body}
                </button>
              ) : (
                <div className="glass-inset px-1.5 py-1 max-sm:px-1.5 max-sm:py-1">{body}</div>
              )}
            </li>
          )
        })}
      </ul>
      ) : null}
    </section>
  )
}