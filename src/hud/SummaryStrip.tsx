type Props = {
  summary: string
  issPassLine: string | null
  catalogAge: string | null
  aircraftStatus?: string
  hidden: boolean
}

export function SummaryStrip({ summary, issPassLine, catalogAge, aircraftStatus, hidden }: Props) {
  if (hidden) return null

  return (
    <footer className="relative z-20 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-gutter-md pointer-events-none">
      <div className="pointer-events-auto rounded-lg bg-dark-surface-container-low/30 backdrop-blur-md border border-white/15 px-gutter-md py-gutter-sm shadow-2xl flex flex-col gap-gutter-xs max-w-xl">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <LegendDot color="bg-dark-tertiary" label="Aircraft" />
          <LegendDot color="bg-dark-secondary" label="Locked" />
          <LegendDot color="bg-dark-primary" label="Planets & ISS" />
          <span className="font-mono text-[12px] text-dark-on-surface tabular-nums">{summary}</span>
        </div>
        {issPassLine ? (
          <p className="font-mono text-[12px] text-dark-primary tabular-nums">{issPassLine}</p>
        ) : null}
        {aircraftStatus ? (
          <p className="font-mono text-[11px] text-dark-on-surface-variant">{aircraftStatus}</p>
        ) : null}
        {catalogAge ? (
          <p className="font-mono text-[11px] text-dark-on-surface-variant">Catalog {catalogAge}</p>
        ) : null}
        <p className="text-[10px] text-dark-outline">
          Aircraft via{' '}
          <a href="https://www.adsb.lol/" className="text-dark-primary underline" target="_blank" rel="noreferrer">
            adsb.lol
          </a>{' '}
          /{' '}
          <a href="https://adsb.fi/" className="text-dark-primary underline" target="_blank" rel="noreferrer">
            adsb.fi
          </a>
        </p>
      </div>
    </footer>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-gutter-xs">
      <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
      <span className="font-label text-[12px] text-dark-on-surface-variant">{label}</span>
    </span>
  )
}