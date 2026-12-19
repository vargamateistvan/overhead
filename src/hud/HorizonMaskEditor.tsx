import { HORIZON_SECTORS, type HorizonMask } from '../data/horizonMask'

type Props = {
  mask: HorizonMask
  onChange: (mask: HorizonMask) => void
}

export function HorizonMaskEditor({ mask, onChange }: Props) {
  const setSector = (index: number, value: number) => {
    const next = [...mask]
    next[index] = value
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="hud-kicker">Horizon obstructions</p>
      <p className="text-[9px] text-dark-on-surface-variant leading-snug">
        Blocked elevation per 22.5° sector (trees, hills). Saved for this site.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {mask.map((deg, i) => (
          <label key={i} className="flex flex-col gap-0.5">
            <span className="font-mono text-[8px] text-dark-on-surface-variant tabular-nums">
              {i * (360 / HORIZON_SECTORS)}°–{(i + 1) * (360 / HORIZON_SECTORS)}°
            </span>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={deg}
              className="hud-time-range"
              onChange={(e) => setSector(i, Number(e.target.value))}
            />
            <span className="font-mono text-[8px] tabular-nums text-dark-on-surface">{deg}°</span>
          </label>
        ))}
      </div>
    </div>
  )
}