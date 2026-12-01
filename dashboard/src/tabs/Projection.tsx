import { useCallback, useMemo, useState } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtDate, fmtPct } from '../i18n'
import { monthKey, monthsBetween, type Meta, type Forecast, type Inflation, type Summaries, type Level } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { fvaOption } from '../components/charts'
import { Seg, Panel, RangePicker, useRange, Table } from '../components/ui'
import { LevelBadge, MonthPicker } from '../components/Shell'
import AISummary from '../components/AISummary'

interface Props { meta: Meta; fc: Forecast[]; infl: Inflation[]; sums: Summaries }

export default function Projection({ meta, fc, infl, sums }: Props) {
  const { lang, month } = useApp()
  const [h, setH] = useState<'1' | '3'>('1')
  const [model, setModel] = useState<'locked' | 'combination'>('locked')
  const hn = Number(h) as 1 | 3
  const sel = useMemo(() => fc.filter(f => f.model_key === model), [fc, model])
  const inflBy = useMemo(() => new Map(infl.map(r => [monthKey(r.month), r])), [infl])
  const fo = useMemo(() => sel.filter(f => f.target === `m${h}` && f.fixed_origin), [sel, h])
  const targets = useMemo(() => fo.map(f => monthKey(f.target_month)), [fo])
  const months = useMemo(() => monthsBetween('2015-01', targets[targets.length - 1] ?? monthKey(meta.as_of)), [targets, meta.as_of])
  const [range, setRange] = useRange(months, '2019-01')
  const [tm, setTm] = useState<string>('')
  const target = targets.includes(tm) ? tm : (targets.includes(month) ? month : targets[targets.length - 1])
  const trainEnd = monthKey(meta.validation_start)

  const fva = useCallback((k: Tokens) => fvaOption(k, { lang, range, fc: sel, infl: inflBy, h: hn, mark: target, trainEnd }), [lang, range, sel, inflBy, hn, target, trainEnd])

  const path = useCallback((k: Tokens) => {
    const z = sel.filter(f => f.target === `m${h}` && monthKey(f.target_month) === target)
    const act = inflBy.get(target)
    const rel = act?.mtm != null && act.release && act.release <= meta.as_of
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 36, bottom: 44 },
      legend: { ...base(k).legend, top: 0, left: 0, data: [t('seriesForecast', lang), t('seriesBand', lang)] },
      tooltip: { ...base(k).tooltip, trigger: 'axis', formatter: (ps: { dataIndex: number }[]) => {
        const f = z[ps[0].dataIndex]
        return `<b>${fmtDate(f.date, lang)}</b><br/>${t('seriesForecast', lang)}: ${fmtPct(f.pred, lang)}%<br/>${t('seriesBand', lang)}: ${fmtPct(f.pi_low, lang)}% ${t('to', lang)} ${fmtPct(f.pi_high, lang)}%<br/>${t(f.warning, lang)}, ${t('pHigh', lang)} ${Math.round(f.p_High * 100)}%`
      } },
      xAxis: { type: 'category', data: z.map(f => f.date), name: t('axisDate', lang), nameLocation: 'middle', nameGap: 28, boundaryGap: false, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: (v: string) => fmtDate(v, lang) } },
      yAxis: { type: 'value', name: t('axisMtM', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 1, false) } },
      series: [
        { name: 'lo', type: 'line', data: z.map(f => f.pi_low), stack: 'b', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, silent: true },
        { name: t('seriesBand', lang), type: 'line', data: z.map(f => f.pi_high - f.pi_low), stack: 'b', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: k.band }, itemStyle: { color: k.band }, silent: true },
        { name: t('seriesForecast', lang), type: 'line', data: z.map(f => f.pred), showSymbol: false, lineStyle: { width: 2, color: k.forecast }, itemStyle: { color: k.forecast },
          markLine: rel ? { symbol: 'none', lineStyle: { color: k.gold, width: 2 }, label: { color: k.tx, formatter: `${t('seriesActual', lang)} ${fmtPct(act!.mtm, lang)}%`, position: 'insideEndTop' }, data: [{ yAxis: act!.mtm }] } : undefined },
      ],
    }
  }, [sel, h, target, inflBy, meta.as_of, lang])

  const prob = useCallback((k: Tokens) => {
    const ms = monthsBetween(range[0] < trainEnd ? trainEnd : range[0], range[1])
    const by = new Map(fo.map(f => [monthKey(f.target_month), f]))
    const lv: Level[] = ['Low', 'Medium', 'High']
    const col = { Low: k.low, Medium: k.medium, High: k.high }
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 44, bottom: 62 },
      legend: { ...base(k).legend, top: 0, left: 0 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', formatter: (ps: { dataIndex: number }[]) => {
        const m = ms[ps[0].dataIndex], f = by.get(m)
        if (!f) return fmtMonth(m, lang)
        return `<b>${fmtMonth(m, lang)}</b><br/>${lv.map(l => `${t(l, lang)}: ${Math.round((f as unknown as Record<string, number>)['p_' + l] * 100)}%`).join('<br/>')}<br/>${t('colWarning', lang)}: ${t(f.warning, lang)}${f.actual_level ? `<br/>${t('actualLevel', lang)}: ${t(f.actual_level, lang)}` : ''}`
      } },
      xAxis: { type: 'category', data: ms, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', max: 1, name: t('axisProb', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => `${Math.round(v * 100)}%` } },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: k.line, textStyle: { color: k.mu }, labelFormatter: (_: number, v: string) => fmtMonth(v, lang) }],
      series: [
        ...lv.map(l => ({ name: t(l, lang), type: 'bar', stack: 'p', barCategoryGap: '20%', itemStyle: { color: col[l], borderColor: k.surface, borderWidth: 1 },
          data: ms.map(m => (by.get(m) as unknown as Record<string, number> | undefined)?.['p_' + l] ?? null) })),
        { name: t('actualLevel', lang), type: 'scatter', symbol: 'diamond', symbolSize: 9, symbolOffset: [0, -9], clip: false, itemStyle: { color: k.tx }, tooltip: { show: false },
          data: ms.map(m => { const a = by.get(m)?.actual_level; return a ? { value: 1, itemStyle: { color: col[a], borderColor: k.tx, borderWidth: 1 } } : null }) },
      ],
    }
  }, [range, fo, trainEnd, lang])

  const rows = useMemo(() => [...fo].reverse().slice(0, 12).map(f => {
    const a = inflBy.get(monthKey(f.target_month))
    const rel = a?.mtm != null && a.release && a.release <= meta.as_of
    return { tm: monthKey(f.target_month), pred: f.pred, w: f.warning, act: rel ? a!.mtm : null, err: rel ? f.pred - a!.mtm! : null }
  }), [fo, inflBy, meta.as_of])

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="toolbar">
        <Seg value={h} onChange={setH} label={t('horizon', lang)} options={[{ v: '1', l: t('h1', lang) }, { v: '3', l: t('h3', lang) }]} />
        <Seg value={model} onChange={setModel} label={t('model', lang)} options={[{ v: 'locked', l: t('modelLocked', lang) }, { v: 'combination', l: t('modelCombo', lang) }]} />
        <RangePicker months={months} range={range} onChange={setRange} />
      </div>
      {model === 'combination' && <p className="note" style={{ margin: 0 }}>{t('comboNote', lang)}</p>}
      <div className="grid g-2">
        <Panel title={t(hn === 1 ? 'm1' : 'm3', lang)} note={t('fvaNote', lang)}><Chart option={fva} label={t('fvaTitle', lang)} /></Panel>
        <AISummary sums={sums} viewKey={`projection|${month}|m${h}`} rangeKind="projection" rangeSuffix={`|m${h}`} />
      </div>
      <div className="grid g-2">
        <Panel title={t('pathTitle', lang)} note={t('pathNote', lang)}
          right={targets.length > 0 && <MonthPicker value={target} months={targets} onChange={setTm} label={t('colTarget', lang)} />}>
          <Chart option={path} className="chart short" label={t('pathTitle', lang)} />
        </Panel>
        <Panel title={t('recentTable', lang)}>
          <Table rows={rows} cols={[
            { k: 'tm', l: t('colTarget', lang), f: v => fmtMonth(String(v), lang) },
            { k: 'pred', l: t('colForecast', lang), num: true, f: v => fmtPct(v as number, lang) },
            { k: 'w', l: t('colWarning', lang), f: v => <LevelBadge level={v as Level} lang={lang} /> },
            { k: 'act', l: t('colActual', lang), num: true, f: v => (v == null ? t('notReleased', lang) : fmtPct(v as number, lang)) },
            { k: 'err', l: t('colError', lang), num: true, f: v => (v == null ? '–' : fmtPct(v as number, lang)) },
          ]} />
        </Panel>
      </div>
      <Panel title={t('probTitle', lang)} note={t('probNote', lang)}><Chart option={prob} label={t('probTitle', lang)} /></Panel>
    </div>
  )
}
