import type { SkyTarget } from '../types'

type Props = {
  target: SkyTarget | null
  locked: boolean
  onClose: () => void
  onLockToggle: () => void
}

export function Inspector({ target, locked, onClose, onLockToggle }: Props) {
  if (!target) return null

  const isAircraft = target.kind === 'aircraft'
  const titleClass = isAircraft
    ? 'font-mono text-[11px] leading-tight font-semibold text-dark-secondary tabular-nums'
    : 'font-mono text-[11px] leading-tight font-semibold text-dark-primary tabular-nums'

  return (
    <article className="pointer-events-auto glass-panel w-full sm:max-w-[15rem] p-2 flex flex-col gap-2">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-2 h-2 rounded-full ${isAircraft ? 'bg-dark-secondary' : 'bg-dark-primary'}`}
            />
            <h2 className={titleClass}>{target.label}</h2>
            {target.badge ? (
              <span
                className={`px-1.5 py-px rounded-full font-mono text-[9px] leading-tight tabular-nums border ${
                  isAircraft
                    ? 'border-dark-secondary/25 bg-dark-secondary/[0.06] text-dark-secondary'
                    : 'border-dark-primary/25 bg-dark-primary/[0.06] text-dark-primary'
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