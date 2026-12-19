import type { AstronomyEvent } from '../data/astronomyEvents'
import { AstronomyEventsBox } from './AstronomyEventsBox'
import { SummaryStrip } from './SummaryStrip'

type Props = {
  hidden: boolean
  nowMs: number
  onSelectEvent?: (event: AstronomyEvent) => void
  summary: string
  issPassLine: string | null
  onIssPassClick?: () => void
  meteorPeakLine?: string
  catalogAge: string | null
  catalogStale?: boolean
  conditionsLine?: string
  spaceWeatherLine?: string
  aircraftStatus?: string
}

export function InfoPanel({
  hidden,
  nowMs,
  onSelectEvent,
  summary,
  issPassLine,
  onIssPassClick,
  meteorPeakLine,
  catalogAge,
  catalogStale,
  conditionsLine,
  spaceWeatherLine,
  aircraftStatus,
}: Props) {
  if (hidden) return null

  return (
    <aside
      aria-label="Sky information"
      className="hud-corner-panel hud-corner-panel-left info-panel-dock glass-scroll"
    >
      <AstronomyEventsBox
        embedded
        hidden={false}
        nowMs={nowMs}
        onSelectEvent={onSelectEvent}
      />
      <SummaryStrip
        hidden={false}
        summary={summary}
        issPassLine={issPassLine}
        onIssPassClick={onIssPassClick}
        meteorPeakLine={meteorPeakLine}
        catalogAge={catalogAge}
        catalogStale={catalogStale}
        conditionsLine={conditionsLine}
        spaceWeatherLine={spaceWeatherLine}
        aircraftStatus={aircraftStatus}
      />
    </aside>
  )
}