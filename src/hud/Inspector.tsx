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
    ? 'font-mono text-[13px] leading-[18px] font-semibold text-dark-secondary tabular-nums'
    : 'font-mono text-[13px] leading-[18px] font-semibold text-dark-primary tabular-nums'

  return (
    <article className="pointer-events-auto w-full lg:w-80 rounded-lg bg-dark-surface-container-low/30 backdrop-blur-md border border-white/15 p-gutter-md shadow-2xl flex flex-col gap-gutter-md">
      <header className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`w-2 h-2 rounded-full ${isAircraft ? 'bg-dark-secondary' : 'bg-dark-primary'}`}
            />
            <h2 className={titleClass}>{target.label}</h2>
            {target.badge ? (
              <span
                className={`px-gutter-sm py-0.5 rounded-full font-mono text-[12px] leading-[15px] tabular-nums ${
                  isAircraft
                    ? 'bg-dark-secondary/15 text-dark-secondary'
                    : 'bg-dark-primary/15 text-dark-primary'
                }`}
              >
                {target.badge}
              </span>
            ) : null}
          </div>
          {target.subtitle ? (
            <p className="font-body text-[12px] leading-[16px] text-dark-on-surface-variant">
              {target.subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="Close inspector"
          onClick={onClose}
          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 border border-white/15 text-dark-on-surface-variant hover:bg-white/10 hover:text-dark-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[14px] leading-[20px]" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <div className="rounded bg-dark-surface-container/35 border border-white/10 p-gutter-sm">
          <span className="block font-label text-[12px] leading-[14px] font-medium text-dark-on-surface-variant">
            {target.m1Label ?? '—'}
          </span>
          <span className="font-mono text-[13px] leading-[18px] font-semibold text-dark-on-surface tabular-nums">
            {target.m1Val ?? '—'}
          </span>
        </div>
        <div className="rounded bg-dark-surface-container/35 border border-white/10 p-gutter-sm">
          <span className="block font-label text-[12px] leading-[14px] font-medium text-dark-on-surface-variant">
            {target.m2Label ?? 'Azimuth / El'}
          </span>
          <span className="font-mono text-[13px] leading-[18px] font-semibold text-dark-on-surface tabular-nums">
            {target.m2Val ?? '—'}
          </span>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm">
        <span className="font-mono text-[12px] leading-[15px] text-dark-on-surface-variant tabular-nums">
          {target.note ?? ''}
        </span>
        <button
          type="button"
          onClick={onLockToggle}
          className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-[12px] leading-[14px] font-medium border transition-colors ${
            locked
              ? 'bg-dark-secondary/20 text-dark-secondary border-dark-secondary/45'
              : 'bg-dark-primary/20 text-dark-primary border-dark-primary/45 hover:bg-dark-primary/30'
          }`}
        >
          <span>{locked ? 'Unlock' : 'Lock target'}</span>
        </button>
      </footer>
    </article>
  )
}