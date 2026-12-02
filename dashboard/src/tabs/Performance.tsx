import { useCallback, useMemo, useState } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtPct } from '../i18n'
import { useData, monthKey, type Meta, type Forecast, type Inflation, type Summaries, type Level } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { fvaOption } from '../components/charts'
import { Seg, Panel, Table, num, pct0 } from '../components/ui'
import AISummary from '../components/AISummary'

type R = Record<string, unknown>
const TR: Record<string, string> = {
  'no significant difference': 'tidak berbeda signifikan', 'selected significantly better': 'model terpilih signifikan lebih baik',
  'selected significantly worse': 'model terpilih signifikan lebih buruk', selected: 'terpilih', benchmark: 'pembanding', ablation: 'ablasi', comparator: 'pembanding keluarga lain',
}
type Perf = Record<string, R[]>

export default function Performance({ meta, fc, infl, sums }: { meta: Meta; fc: Forecast[]; infl: Inflation[]; sums: Summaries }) {
  const { lang } = useApp()
  const { data } = useData<[Perf]>('performance.json')
  const [h, setH] = useState<'1' | '3'>('1')
  const tg = `m${h}`
  const P = data?.[0]
  const testStart = monthKey(meta.test_start)
  const locked = useMemo(() => fc.filter(f => f.model_key === 'locked'), [fc])
  const inflBy = useMemo(() => new Map(infl.map(r => [monthKey(r.month), r])), [infl])
  const fo = useMemo(() => locked.filter(f => f.target === tg && f.fixed_origin && monthKey(f.target_month) >= testStart && f.actual != null), [locked, tg, testStart])
  const range: [string, string] = [testStart, fo.length ? monthKey(fo[fo.length - 1].target_month) : testStart]

  const sel = P?.Test_accuracy.find(r => r.target === tg && r.role === 'selected')
  const bench = P?.Test_accuracy.filter(r => r.target === tg && r.role === 'benchmark').sort((a, b) => (a.RMSE as number) - (b.RMSE as number))[0]
  const dm = P?.Diebold_Mariano.find(r => r.target === tg && r.vs === bench?.model)
  const ws = P?.Warning_skill_test.find(r => r.target === tg && r.model === 'locked Hybrid' && r.view === 'fixed origin')

  const fva = useCallback((k: Tokens) => fvaOption(k, { lang, range, fc: locked, infl: inflBy, h: Number(h) as 1 | 3, trainEnd: monthKey(meta.validation_start) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, range[0], range[1], locked, inflBy, h, meta.validation_start])
  const err = useCallback((k: Tokens) => {
    const ax = axis(k)
    const e = fo.map(f => f.pred - (f.actual as number))
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 14, bottom: 40 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: { dataIndex: number }[]) => { const f = fo[ps[0].dataIndex]; return `<b>${fmtMonth(f.target_month, lang)}</b><br/>${t('seriesForecast', lang)}: ${fmtPct(f.pred, lang)}%<br/>${t('seriesActual', lang)}: ${fmtPct(f.actual, lang)}%<br/>${t('colError', lang)}: ${fmtPct(e[ps[0].dataIndex], lang)}` } },
      xAxis: { type: 'category', data: fo.map(f => monthKey(f.target_month)), ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', name: t('axisErr', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 1) } },
      series: [{ type: 'bar', barCategoryGap: '25%', data: e.map(v => ({ value: v, itemStyle: { color: v >= 0 ? k.cat('news') : k.cat('persistence'), borderRadius: v >= 0 ? [3, 3, 0, 0] : [0, 0, 3, 3] } })) }],
    }
  }, [fo, lang])
  const years = useCallback((k: Tokens) => {
    const rows = (P?.RMSE_by_view ?? []).filter(r => r.target === tg)
    const s = rows.find(r => r.role === 'selected'), b = rows.find(r => r.model === bench?.model)
    const ys = Object.keys(s ?? {}).filter(x => /^\d{4}/.test(x)).sort()
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 36, bottom: 30 },
      legend: { ...base(k).legend, top: 0, left: 0 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => num(v, lang) },
      xAxis: { type: 'category', data: ys, ...ax, splitLine: { show: false } },
      yAxis: { type: 'value', name: t('axisRmse', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => num(v, lang, 1) } },
      series: [
        { name: String(s?.model ?? t('modelLocked', lang)), type: 'bar', barGap: '10%', itemStyle: { color: k.forecast, borderRadius: [4, 4, 0, 0] }, data: ys.map(y => s?.[y]) },
        { name: String(b?.model ?? t('kBench', lang)), type: 'bar', itemStyle: { color: k.mu, borderRadius: [4, 4, 0, 0] }, data: ys.map(y => b?.[y]) },
      ],
    }
  }, [P, tg, bench, lang])

  // trust of the latest forecast: precision of its warning level in the test period
  const latest = locked.filter(f => f.target === tg).slice(-1)[0]
  const conf = (P?.Confusion_locked ?? []).filter(r => r.target === tg)
  const lv = latest?.warning as Level | undefined
  const colN = lv ? conf.reduce((s, r) => s + (r[`warning ${lv}`] as number), 0) : 0
  const hit = lv ? (conf.find(r => r.actual === `actual ${lv}`)?.[`warning ${lv}`] as number) ?? 0 : 0
  const trust = lv && colN ? t('trustText', lang).replaceAll('{L}', t(lv, lang)).replace('{p}', pct0(hit / colN, lang)).replace('{n}', String(hit)).replace('{N}', String(colN)).replace('{c}', pct0(ws?.coverage_80, lang)) : ''

  if (!P) return <div className="panel placeholder"><p className="muted">{t('loading', lang)}</p></div>
  const tiles = [
    { l: t('kRmse', lang), v: num(sel?.RMSE, lang), s: String(sel?.model ?? '') },
    { l: t('kBench', lang), v: num(bench?.RMSE, lang), s: String(bench?.model ?? '') },
    { l: t('kDm', lang), v: num(dm?.p_value, lang), s: lang === 'id' ? TR[String(dm?.verdict)] ?? String(dm?.verdict ?? '') : String(dm?.verdict ?? '') },
    { l: t('kDir', lang), v: pct0(sel?.direction_acc, lang), s: '' },
    { l: t('kHit', lang), v: `${ws?.High_hits ?? '–'} / ${ws?.actual_High ?? '–'}`, s: pct0(ws?.High_hit_rate, lang) },
    { l: t('kRpss', lang), v: num(ws?.RPSS_vs_clim, lang, 2), s: '' },
    { l: t('kCov', lang), v: pct0(ws?.coverage_80, lang), s: '' },
  ]
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="toolbar">
        <Seg value={h} onChange={setH} label={t('horizon', lang)} options={[{ v: '1', l: t('h1', lang) }, { v: '3', l: t('h3', lang) }]} />
        <span className="muted small">{t('perfIntro', lang)}</span>
      </div>
      <div className="tiles">{tiles.map(x => <div className="tile" key={x.l}><div className="s">{x.l}</div><div className="v">{x.v}</div><div className="s">{x.s}</div></div>)}</div>
      <div className="grid g-2">
        <Panel title={t(h === '1' ? 'm1' : 'm3', lang)} note={t('fvaNote', lang)}><Chart option={fva} label={t('fvaTitle', lang)} /></Panel>
        <div className="grid">
          <Panel title={t('trustTitle', lang)}><p style={{ margin: 0 }}>{trust}</p></Panel>
          <AISummary sums={sums} viewKey="performance|all" />
        </div>
      </div>
      <div className="grid g-2e">
        <Panel title={t('errTitle', lang)}><Chart option={err} className="chart short" label={t('errTitle', lang)} /></Panel>
        <Panel title={t('yearTitle', lang)}><Chart option={years} className="chart short" label={t('yearTitle', lang)} /></Panel>
      </div>
      <div className="grid g-2e">
        <Panel title={t('compTitle', lang)}>
          <Table rows={P.Test_accuracy.filter(r => r.target === tg)} cols={[
            { k: 'model', l: t('colModel', lang) }, { k: 'role', l: t('colRole', lang), f: v => (lang === 'id' ? TR[String(v)] ?? String(v) : String(v)) },
            { k: 'RMSE', l: 'RMSE', num: true, f: v => num(v, lang) }, { k: 'MAE', l: t('colMae', lang), num: true, f: v => num(v, lang) },
            { k: 'bias', l: t('colBias', lang), num: true, f: v => num(v, lang) }, { k: 'direction_acc', l: t('kDir', lang), num: true, f: v => pct0(v, lang) },
          ]} />
        </Panel>
        <Panel title={t('dmTitle', lang)}>
          <Table rows={P.Diebold_Mariano.filter(r => r.target === tg)} cols={[
            { k: 'vs', l: t('colVs', lang) }, { k: 'RMSE_vs', l: 'RMSE', num: true, f: v => num(v, lang) },
            { k: 'p_value', l: t('colP', lang), num: true, f: v => num(v, lang) }, { k: 'verdict', l: t('colVerdict', lang), f: v => (lang === 'id' ? TR[String(v)] ?? String(v) : String(v)) },
          ]} />
        </Panel>
      </div>
      <Panel title={t('confTitle', lang)} note={t('confNote', lang)}>
        <Table rows={conf} cols={[
          { k: 'actual', l: t('actualLevel', lang), f: v => t(String(v).replace('actual ', '') as Level, lang) },
          ...(['Low', 'Medium', 'High'] as Level[]).map(l => ({ k: `warning ${l}`, l: `${t('colWarning', lang)}: ${t(l, lang)}`, num: true })),
        ]} />
      </Panel>
    </div>
  )
}
