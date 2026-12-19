type Props = {
  summary: string
  issPassLine: string | null
  onIssPassClick?: () => void
  meteorPeakLine?: string
  catalogAge: string | null
  catalogStale?: boolean
  conditionsLine?: string
  spaceWeatherLine?: string
  aircraftStatus?: string
  hidden: boolean
  compact?: boolean
}

export function SummaryStrip({
  summary,
  issPassLine,
  onIssPassClick,
  meteorPeakLine,
  catalogAge,
  catalogStale,
  conditionsLine,
  spaceWeatherLine,
  aircraftStatus,
  hidden,
  compact = false,
}: Props) {
  if (hidden) return null
  if (compact && !issPassLine && !meteorPeakLine) return null

  return (
    <div className="pointer-events-auto hud-station me-auto min-w-0 max-w-md flex-1 px-2 py-1.5 flex flex-col gap-0.5 sm:flex-none sm:w-auto">
      {!compact ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="hidden sm:contents">
            <LegendDot color="bg-dark-tertiary" label="Ac" />
            <LegendDot color="bg-dark-secondary" label="Lock" />
            <LegendDot color="bg-dark-primary" label="Sky" />
          </span>
          <span className="font-mono text-[10px] text-dark-on-surface tabular-nums">{summary}</span>
        </div>
      ) : null}
      {issPassLine ? (
        onIssPassClick ? (
          <button
            type="button"
            className="text-left font-mono text-[10px] leading-tight text-dark-primary tabular-nums hover:underline"
            onClick={onIssPassClick}
          >
            {issPassLine}
          </button>
        ) : (
          <p className="font-mono text-[10px] leading-tight text-dark-primary tabular-nums">{issPassLine}</p>
        )
      ) : null}
      {!compact && meteorPeakLine ? (
        <p className="font-mono text-[10px] leading-tight text-dark-secondary tabular-nums">
          {meteorPeakLine}
        </p>
      ) : null}
      {!compact && conditionsLine ? (
        <p className="font-mono text-[10px] leading-tight text-dark-on-surface-variant">{conditionsLine}</p>
      ) : null}
      {!compact && spaceWeatherLine ? (
        <p className="font-mono text-[10px] leading-tight text-dark-secondary tabular-nums">
          {spaceWeatherLine}
        </p>
      ) : null}
      {!compact && aircraftStatus ? (
        <p className="font-mono text-[9px] text-dark-on-surface-variant">{aircraftStatus}</p>
      ) : null}
      {!compact && catalogAge ? (
        <p
          className={`hidden sm:block font-mono text-[9px] tabular-nums ${
            catalogStale
              ? 'text-dark-tertiary'
              : 'text-dark-on-surface-variant/80'
          }`}
        >
          {catalogStale && !catalogAge.includes('unavailable')
            ? catalogAge
            : `Catalog ${catalogAge}`}
        </p>
      ) : null}
    </div>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`w-1.5 h-1.5 rounded-full ${color}`} />
      <span className="font-label text-[9px] text-dark-on-surface-variant">{label}</span>
    </span>
  )
}