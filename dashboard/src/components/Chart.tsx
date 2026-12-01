import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { LineChart, BarChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, MarkAreaComponent, MarkLineComponent, AxisPointerComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useApp } from '../state'

echarts.use([LineChart, BarChart, ScatterChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, MarkAreaComponent, MarkLineComponent, AxisPointerComponent, CanvasRenderer])

/** Theme tokens read from CSS so charts follow the light / dark switch. */
export function tokens() {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string) => s.getPropertyValue(n).trim()
  return {
    tx: v('--tx'), mu: v('--mu'), line: v('--line'), surface: v('--surface'), blue: v('--blue'), gold: v('--gold'),
    actual: v('--actual'), forecast: v('--forecast'), band: v('--band'),
    low: v('--low'), medium: v('--medium'), high: v('--high'),
    cat: (c: string) => v(`--d-${c}`),
  }
}
export type Tokens = ReturnType<typeof tokens>

/** Shared chart chrome: recessive grid and axes, tooltip in the glass style. */
export const base = (k: Tokens) => ({
  animationDuration: 500,
  textStyle: { fontFamily: 'Inter, system-ui, sans-serif', color: k.tx },
  tooltip: {
    backgroundColor: k.surface, borderColor: k.line, textStyle: { color: k.tx, fontSize: 12 }, extraCssText: 'border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);',
  },
  legend: { textStyle: { color: k.tx, fontSize: 12 }, icon: 'roundRect', itemWidth: 14, itemHeight: 8 },
})
export const axis = (k: Tokens) => ({
  axisLine: { lineStyle: { color: k.line } }, axisTick: { show: false }, axisLabel: { color: k.mu, fontSize: 11 },
  splitLine: { lineStyle: { color: k.line } }, nameTextStyle: { color: k.mu, fontSize: 11 },
})

export default function Chart({ option, className = 'chart', label, onClick }: { option: (k: Tokens) => echarts.EChartsCoreOption; className?: string; label: string; onClick?: (p: { name?: string; dataIndex?: number }) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const inst = useRef<echarts.ECharts | null>(null)
  const { theme } = useApp()
  useEffect(() => {
    if (!ref.current) return
    inst.current = echarts.init(ref.current, undefined, { renderer: 'canvas' })
    const ro = new ResizeObserver(() => inst.current?.resize())
    ro.observe(ref.current)
    return () => { ro.disconnect(); inst.current?.dispose(); inst.current = null }
  }, [])
  useEffect(() => { inst.current?.setOption(option(tokens()), { notMerge: true }) }, [option, theme])
  useEffect(() => {
    const c = inst.current
    if (!c || !onClick) return
    c.on('click', onClick as never)
    return () => { c.off('click', onClick as never) }
  }, [onClick])
  return <div ref={ref} className={className} role="img" aria-label={label} />
}
