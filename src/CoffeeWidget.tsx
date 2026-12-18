import { useEffect } from 'react'
import { useMediaQuery } from './hooks/useMediaQuery'
import { loadScriptOnce, runWhenIdle } from './lib/idle'

const COFFEE_WIDGET_MIN_WIDTH_PX = 768
const BMC_SCRIPT_ID = 'bmc-widget-script'
/** Bright accent on dark sky (`--color-dark-tertiary`); teal primary was too low-contrast. */
const BMC_WIDGET_COLOR = 'fbbf24'

type CoffeeWidgetProps = {
  /** Hide while the inspector panel is open so it does not overlap detail UI. */
  suppressed?: boolean
}

export function CoffeeWidget({ suppressed = false }: CoffeeWidgetProps) {
  const isWideViewport = useMediaQuery(`(min-width: ${COFFEE_WIDGET_MIN_WIDTH_PX}px)`)

  useEffect(() => {
    if (!isWideViewport) return
    runWhenIdle(() => {
      const script = loadScriptOnce(
        BMC_SCRIPT_ID,
        'https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js',
        {
          'data-name': 'BMC-Widget',
          'data-cfasync': 'false',
          'data-id': 'matt_varga',
          'data-description': 'Support me on Buy me a coffee!',
          'data-message': '',
          'data-color': BMC_WIDGET_COLOR,
          'data-position': 'Right',
          'data-x_margin': '18',
          'data-y_margin': '18',
        },
      )
      if (!script || script.dataset.bmcInit) return
      script.dataset.bmcInit = 'pending'
      script.addEventListener(
        'load',
        () => {
          script.dataset.bmcInit = 'done'
          window.dispatchEvent(new Event('DOMContentLoaded'))
        },
        { once: true },
      )
    })
  }, [isWideViewport])

  useEffect(() => {
    document.documentElement.toggleAttribute('data-bmc-suppressed', suppressed)
    return () => document.documentElement.removeAttribute('data-bmc-suppressed')
  }, [suppressed])

  useEffect(() => {
    const styleId = 'bmc-hide-style'
    let style = document.getElementById(styleId) as HTMLStyleElement | null
    if (!style) {
      style = document.createElement('style')
      style.id = styleId
      document.head.appendChild(style)
    }
    style.textContent = `
@media (max-width: ${COFFEE_WIDGET_MIN_WIDTH_PX - 1}px){
  #bmc-wbtn,#bmc-widget-banner,.bmc-btn-container{display:none!important}
}
html[data-bmc-suppressed] #bmc-wbtn,
html[data-bmc-suppressed] #bmc-widget-banner,
html[data-bmc-suppressed] .bmc-btn-container{
  display:none!important;
}
#bmc-wbtn{
  background-color:#fbbf24!important;
  border:2px solid #5da9c4!important;
  box-shadow:0 0 0 1px rgb(93 169 196 / 0.25),0 4px 16px rgb(0 0 0 / 0.55)!important;
}
#bmc-wbtn img,#bmc-wbtn svg{
  filter:brightness(0.15)!important;
}
`
  }, [])

  return null
}