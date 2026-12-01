import { useCallback, useMemo } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtDate, type Key } from '../i18n'
import { useData, monthKey, monthsBetween, type Meta, type Summaries } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { Panel, RangePicker, useRange } from '../components/ui'
import AISummary from '../components/AISummary'

interface Daily { date: string; usd_idr: number | null; brent_usd: number | null }
interface Monthly { month: string; bi_rate: number | null; m2_yoy_pct: number | null; bi_rate_release: string | null; m2_release: string | null }
type Bundle = [{ daily: Daily[]; monthly: Monthly[] }]

export default function Macro({ meta, sums }: { meta: Meta; sums: Summaries }) {
  const { lang, month } = useApp()
  const { data } = useData<Bundle>('macro.json')
  const months = useMemo(() => monthsBetween('2015-01', monthKey(meta.as_of)), [meta.as_of])
  const [range, setRange] = useRange(months)
  const loc = lang === 'id' ? 'id-ID' : 'en-GB'

  const daily = useCallback((field: 'usd_idr' | 'brent_usd', title: Key, unit: Key, color: string, digits: number) => (k: Tokens) => {
    const z = (data?.[0].daily ?? []).filter(d => d[field] != null && d.date.slice(0, 7) >= range[0] && d.date.slice(0, 7) <= range[1])
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 64, right: 18, top: 14, bottom: 34 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', formatter: (ps: { dataIndex: number }[]) => { const d = z[ps[0].dataIndex]; return `<b>${fmtDate(d.date, lang)}</b><br/>${t(title, lang)}: ${d[field]!.toLocaleString(loc, { maximumFractionDigits: digits })}` } },
      xAxis: { type: 'category', data: z.map(d => d.date), boundaryGap: false, ...ax, splitLine: { show: false },
        axisLabel: { ...ax.axisLabel, interval: (i: number) => i === 0 || z[i].date.slice(0, 4) !== z[i - 1].date.slice(0, 4), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', scale: true, name: t(unit, lang), nameLocation: 'middle', nameGap: 50, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => v.toLocaleString(loc) } },
      dataZoom: [{ type: 'inside' }],
      series: [{ type: 'line', showSymbol: false, data: z.map(d => d[field]), lineStyle: { width: 2, color: k.cat(color) }, itemStyle: { color: k.cat(color) } }],
    }
  }, [data, range, lang, loc])

  const monthly = useCallback((field: 'bi_rate' | 'm2_yoy_pct', title: Key, color: string, step: boolean) => (k: Tokens) => {
    const z = (data?.[0].monthly ?? []).filter(d => d[field] != null && monthKey(d.month) >= range[0] && monthKey(d.month) <= range[1])
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 56, right: 18, top: 14, bottom: 34 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', formatter: (ps: { dataIndex: number }[]) => { const d = z[ps[0].dataIndex]; return `<b>${fmtMonth(d.month, lang)}</b><br/>${t(title, lang)}: ${d[field]!.toLocaleString(loc, { maximumFractionDigits: 2 })}%` } },
      xAxis: { type: 'category', data: z.map(d => monthKey(d.month)), boundaryGap: false, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', scale: true, name: t('axisRate', lang), nameLocation: 'middle', nameGap: 40, ...ax },
      dataZoom: [{ type: 'inside' }],
      series: [{ type: 'line', step: step ? 'end' : undefined, showSymbol: false, data: z.map(d => d[field]), lineStyle: { width: 2, color: k.cat(color) }, itemStyle: { color: k.cat(color) },
        markLine: { symbol: 'none', silent: true, lineStyle: { color: k.gold, type: 'dashed' }, label: { show: false }, data: z.some(d => monthKey(d.month) === month) ? [{ xAxis: month }] : [] } }],
    }
  }, [data, range, lang, loc, month])

  const usd = useMemo(() => daily('usd_idr', 'usdTitle', 'axisIdr', 'exchange_rate', 0), [daily])
  const brent = useMemo(() => daily('brent_usd', 'brentTitle', 'axisUsd', 'oil', 1), [daily])
  const bi = useMemo(() => monthly('bi_rate', 'biTitle', 'monetary', true), [monthly])
  const m2 = useMemo(() => monthly('m2_yoy_pct', 'm2Title', 'monetary', false), [monthly])

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="toolbar"><RangePicker months={months} range={range} onChange={setRange} /></div>
      <p className="note" style={{ margin: 0 }}>{t('macroNote', lang)}</p>
      {!data ? <div className="panel placeholder"><p className="muted">{t('loading', lang)}</p></div> : (
        <>
          <div className="grid g-2e">
            <Panel title={t('usdTitle', lang)}><Chart option={usd} className="chart short" label={t('usdTitle', lang)} /></Panel>
            <Panel title={t('brentTitle', lang)}><Chart option={brent} className="chart short" label={t('brentTitle', lang)} /></Panel>
            <Panel title={t('biTitle', lang)}><Chart option={bi} className="chart short" label={t('biTitle', lang)} /></Panel>
            <Panel title={t('m2Title', lang)}><Chart option={m2} className="chart short" label={t('m2Title', lang)} /></Panel>
          </div>
          <AISummary sums={sums} viewKey={`macro|${month}`} rangeKind="macro" />
        </>
      )}
    </div>
  )
}
