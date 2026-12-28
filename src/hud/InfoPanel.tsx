import { useEffect, useState } from 'react'
import type { AstronomyEvent, IssPassPreview } from '../data/astronomyEvents'
import { AstronomyEventsBox } from './AstronomyEventsBox'
import { SummaryStrip } from './SummaryStrip'

const MOBILE_SKY_EVENTS_KEY = 'overhead.mobileSkyEventsOpen'

function loadMobileSkyEventsOpen(): boolean {
  try {
    return sessionStorage.getItem(MOBILE_SKY_EVENTS_KEY) === '1'
  } catch {
    return false
  }
}

type Props = {
  hidden: boolean
  /** Bottom-right status strip; hidden while the object inspector is open. */
  showSummary?: boolean
  nowMs: number
  onSelectEvent?: (event: AstronomyEvent) => void
  summary: string
  issPass?: IssPassPreview | null
  meteorPeakLine?: string
  catalogAge: string | null
  catalogStale?: boolean
  conditionsLine?: string
  spaceWeatherLine?: string
  aircraftStatus?: string
}

export function InfoPanel({
  hidden,
  showSummary = true,
  nowMs,
  onSelectEvent,
  summary,
  issPass = null,
  meteorPeakLine,
  catalogAge,
  catalogStale,
  conditionsLine,
  spaceWeatherLine,
  aircraftStatus,
}: Props) {
  const [mobileSkyEventsOpen, setMobileSkyEventsOpen] = useState(loadMobileSkyEventsOpen)

  useEffect(() => {
    try {
      sessionStorage.setItem(MOBILE_SKY_EVENTS_KEY, mobileSkyEventsOpen ? '1' : '0')
    } catch {
      // ignore
    }
  }, [mobileSkyEventsOpen])

  if (hidden) return null

  const stripProps = {
    hidden: false as const,
    summary,
    issPassLine: null as string | null,
    meteorPeakLine,
    catalogAge,
    catalogStale,
    conditionsLine,
    spaceWeatherLine,
    aircraftStatus,
  }

  return (
    <>
    <aside
      aria-label="Upcoming sky events"
      className={`pointer-events-auto hud-corner-panel hud-corner-panel-left info-panel-dock info-panel-events glass-scroll ${
        mobileSkyEventsOpen ? '' : 'info-panel-events-collapsed'
      }`}
    >
      <div
        className={`info-panel-events-slot sm:hidden ${
          mobileSkyEventsOpen ? '' : 'info-panel-events-slot-collapsed'
        }`}
      >
        <AstronomyEventsBox
          embedded
          hidden={false}
          nowMs={nowMs}
          maxItems={4}
          issPass={issPass}
          mobileToggle
          mobileExpanded={mobileSkyEventsOpen}
          onMobileExpandedChange={setMobileSkyEventsOpen}
          onSelectEvent={onSelectEvent}
        />
      </div>
      <div className="hidden sm:block">
        <AstronomyEventsBox
          embedded
          hidden={false}
          nowMs={nowMs}
          maxItems={5}
          issPass={issPass}
          onSelectEvent={onSelectEvent}
        />
      </div>
    </aside>
    {showSummary ? (
      <aside
        aria-label="Observing status"
        className="pointer-events-auto hud-corner-panel hud-corner-panel-right info-panel-dock info-panel-summary glass-scroll"
      >
        <div className="sm:hidden">
          <SummaryStrip {...stripProps} compact />
        </div>
        <div className="hidden sm:block">
          <SummaryStrip {...stripProps} />
        </div>
      </aside>
    ) : null}
    </>
  )
}