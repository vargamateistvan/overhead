import type { SkyTarget } from '../types'

type Props = {
  target: SkyTarget | null
  locked: boolean
  extraDetails?: { label: string; value: string }[]
  catalogLoading?: boolean
  className?: string
  onClose: () => void
  onLockToggle: () => void
}

export function Inspector({
  target,
  locked,
  extraDetails,
  catalogLoading,
  className = '',
  onClose,
  onLockToggle,
}: Props) {
  if (!target) return null

  const mergedDetails = [...(target.details ?? []), ...(extraDetails ?? [])]
  const isAircraft = target.kind === 'aircraft'
  const isCelestial =
    target.kind === 'planet' ||
    target.kind === 'moon' ||
    target.kind === 'sun' ||
    target.kind === 'star' ||
    target.kind === 'constellation' ||
    target.kind === 'meteor' ||
    target.kind === 'comet' ||
    target.kind === 'satellite'
  const titleClass = isAircraft
    ? 'font-mono text-[11px] leading-tight font-semibold text-dark-secondary tabular-nums'
    : 'font-mono text-[11px] leading-tight font-semibold text-dark-primary tabular-nums'

  return (
    <article
      className={`pointer-events-auto hud-station flex w-full max-w-none shrink-0 flex-col gap-2 p-2 max-sm:rounded-none ${className} ${
        target.details?.length ? 'sm:max-w-[15rem]' : 'sm:max-w-[13rem]'
      }`}
    >
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-2 h-2 rounded-full ${isAircraft ? 'bg-dark-secondary' : 'bg-dark-primary'}`}
            />
            <h2 className={titleClass}>{target.label}</h2>
            {target.badge ? (
              <span
                className={`px-1.5 py-px rounded-full font-mono text-[9px] leading-tight tabular-nums ${
                  isAircraft
                    ? 'bg-dark-secondary/[0.06] text-dark-secondary'
                    : 'bg-dark-primary/[0.06] text-dark-primary'
                }`}
              >
                {target.badge}
              </span>
            ) : null}
          </div>
          {target.subtitle ? (
            <p className="font-body text-[10px] leading-tight text-dark-on-surface-variant">
              {target.subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="Close inspector"
          onClick={onClose}
          className="glass-btn-icon"
        >
          <span className="material-symbols-outlined text-[12px] leading-none" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      {target.description ? (
        <p className="font-body text-[10px] leading-snug text-dark-on-surface-variant">{target.description}</p>
      ) : null}

      <div className="grid grid-cols-2 gap-1.5">
        <div className="glass-inset p-1.5">
          <span className="block font-label text-[9px] leading-tight font-medium text-dark-on-surface-variant">
            {target.m1Label ?? '—'}
          </span>
          <span className="font-mono text-[11px] leading-tight font-semibold text-dark-on-surface tabular-nums">
            {target.m1Val ?? '—'}
          </span>
        </div>
        <div className="glass-inset p-1.5">
          <span className="block font-label text-[9px] leading-tight font-medium text-dark-on-surface-variant">
            {target.m2Label ?? 'Azimuth / El'}
          </span>
          <span className="font-mono text-[11px] leading-tight font-semibold text-dark-on-surface tabular-nums">
            {target.m2Val ?? '—'}
          </span>
        </div>
      </div>

      {catalogLoading ? (
        <p className="font-body text-[10px] text-dark-on-surface-variant">Loading catalog…</p>
      ) : null}
      {mergedDetails.length > 0 ? (
        <div
          className={`glass-scroll grid gap-1 max-h-[9.5rem] overflow-y-auto overscroll-contain ${
            isCelestial ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {mergedDetails.map((row) => (
            <div key={row.label} className="glass-inset px-1.5 py-1 flex items-baseline justify-between gap-2">
              <span className="font-label text-[9px] leading-tight font-medium text-dark-on-surface-variant shrink-0">
                {row.label}
              </span>
              <span className="font-mono text-[10px] leading-tight font-semibold text-dark-on-surface tabular-nums text-right">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <footer className="flex items-center justify-between gap-gutter-sm">
        <span className="font-mono text-[9px] leading-tight text-dark-on-surface-variant tabular-nums truncate max-w-[55%]">
          {target.note ?? ''}
        </span>
        <button
          type="button"
          onClick={onLockToggle}
          className={`glass-btn shrink-0 gap-1 px-2 py-0.5 font-label text-[9px] leading-tight font-medium ${
            locked ? 'glass-btn-emerald' : 'glass-btn-cyan'
          }`}
        >
          <span>{locked ? 'Unlock' : 'Lock'}</span>
        </button>
      </footer>
    </article>
  )
}