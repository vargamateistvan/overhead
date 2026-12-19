import {
  DOME_ZOOM_BUTTON_STEP,
  DOME_ZOOM_DEFAULT,
  DOME_ZOOM_MAX,
  DOME_ZOOM_MIN,
  DOME_ZOOM_SLIDER_STEP_PCT,
  domeZoomFromPercent,
  domeZoomToPercent,
  isDefaultDomeZoom,
  stepDomeZoom,
} from '../sky/domeZoom'

type Props = {
  zoom: number
  onZoomChange: (zoom: number) => void
}

export function DomeZoomControl({ zoom, onZoomChange }: Props) {
  const percent = domeZoomToPercent(zoom)
  const atDefault = isDefaultDomeZoom(zoom)

  return (
    <div className="hud-zoom-control" role="group" aria-label="Sky dome zoom">
      <button
        type="button"
        className="hud-zoom-btn hud-toolbar-btn hud-toolbar-btn-icon"
        aria-label="Zoom out on sky dome"
        onClick={() => onZoomChange(stepDomeZoom(zoom, -DOME_ZOOM_BUTTON_STEP))}
      >
        <span className="material-symbols-outlined text-[14px] max-sm:text-[12px]" aria-hidden="true">
          zoom_out
        </span>
      </button>
      <input
        type="range"
        className="hud-time-range hud-zoom-range min-w-0 flex-1"
        min={Math.round(DOME_ZOOM_MIN * 100)}
        max={Math.round(DOME_ZOOM_MAX * 100)}
        step={DOME_ZOOM_SLIDER_STEP_PCT}
        value={percent}
        aria-valuemin={Math.round(DOME_ZOOM_MIN * 100)}
        aria-valuemax={Math.round(DOME_ZOOM_MAX * 100)}
        aria-valuenow={percent}
        aria-valuetext={`${percent} percent`}
        onChange={(e) => onZoomChange(domeZoomFromPercent(Number(e.target.value)))}
      />
      <button
        type="button"
        className="hud-zoom-btn hud-toolbar-btn hud-toolbar-btn-icon"
        aria-label="Zoom in on sky dome"
        onClick={() => onZoomChange(stepDomeZoom(zoom, DOME_ZOOM_BUTTON_STEP))}
      >
        <span className="material-symbols-outlined text-[14px] max-sm:text-[12px]" aria-hidden="true">
          zoom_in
        </span>
      </button>
      <button
        type="button"
        className={`hud-zoom-readout font-mono text-[9px] tabular-nums transition-colors ${
          atDefault ? 'text-dark-on-surface-variant' : 'text-dark-primary'
        }`}
        aria-label={atDefault ? `Zoom ${percent} percent` : `Reset zoom from ${percent} percent to 100`}
        title={atDefault ? 'Dome zoom' : 'Reset to 100%'}
        onClick={() => {
          if (!atDefault) onZoomChange(DOME_ZOOM_DEFAULT)
        }}
      >
        {percent}%
      </button>
    </div>
  )
}