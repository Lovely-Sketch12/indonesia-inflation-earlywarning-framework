import { useCallback, useMemo, useState } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtPct, CAT_LABEL } from '../i18n'
import { monthKey, type Meta, type DriverMonth, type Rules, type Summaries } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { catBars, driverBarsOption } from '../components/charts'
import { Seg, Panel, RangePicker, useRange, topicLabel } from '../components/ui'
import AISummary from '../components/AISummary'
import Recommendation from '../components/Recommendation'

interface Props { meta: Meta; dm: DriverMonth[]; rules: Rules; sums: Summaries }
type Row = Record<string, number>

export default function Drivers({ meta, dm, rules, sums }: Props) {
  const { lang, month, setMonth } = useApp()
  const [h, setH] = useState<'1' | '3'>('1')
  const cats = meta.driver_categories
  const rows = useMemo(() => dm.filter(d => d.target === `m${h}`).sort((a, b) => a.target_month.localeCompare(b.target_month)), [dm, h])
  const months = useMemo(() => rows.map(d => monthKey(d.target_month)), [rows])
  const [range, setRange] = useRange(months)
  const inR = useMemo(() => rows.filter(d => { const m = monthKey(d.target_month); return m >= range[0] && m <= range[1] }), [rows, range])
  const cur = rows.find(d => monthKey(d.target_month) === month)

  const overTime = useCallback((k: Tokens) => {
    const ms = inR.map(d => monthKey(d.target_month))
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 56, right: 18, top: 40, bottom: 62 },
      legend: { ...base(k).legend, top: 0, left: 0, data: cats.map(c => CAT_LABEL[c][lang]) },
      tooltip: { ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: { dataIndex: number }[]) => {
        const d = inR[ps[0].dataIndex] as unknown as Row
        const head = `<b>${fmtMonth(ms[ps[0].dataIndex], lang)}</b>${inR[ps[0].dataIndex].period === 'training' ? ' (in-sample)' : ''}`
        return [head, ...cats.map(c => `<span style="color:${k.cat(c)}">■</span> ${CAT_LABEL[c][lang]}: ${fmtPct(d[c], lang, 3)} pp`)].join('<br/>')
      } },
      xAxis: { type: 'category', data: ms, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', name: t('axisPp', lang), nameLocation: 'middle', nameGap: 42, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 2) } },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: k.line, textStyle: { color: k.mu }, labelFormatter: (_: number, v: string) => fmtMonth(v, lang) }],
      series: cats.map(c => ({
        name: CAT_LABEL[c][lang], type: 'bar', stack: 'd', stackStrategy: 'samesign', barCategoryGap: '25%',
        itemStyle: { color: k.cat(c), borderColor: k.surface, borderWidth: 1 }, emphasis: { focus: 'series' },
        data: inR.map(d => (d as unknown as Row)[c]),
        markLine: c === cats[0] && ms.includes(month) ? { symbol: 'none', silent: true, lineStyle: { color: k.gold, type: 'dashed' }, label: { show: false }, data: [{ xAxis: month }] } : undefined,
      })),
    }
  }, [inR, cats, lang, month])

  const importance = useCallback((k: Tokens) => {
    const vals = cats.map(c => inR.reduce((s, d) => s + Math.abs((d as unknown as Row)[c]), 0) / Math.max(inR.length, 1))
    const order = cats.map((c, i) => [c, vals[i]] as const).sort((a, b) => b[1] - a[1])
    return driverBarsOption(k, { lang, keys: order.map(o => o[0]), labels: order.map(o => CAT_LABEL[o[0]][lang]), vals: order.map(o => o[1]), colors: order.map(o => k.cat(o[0])) })
  }, [inR, cats, lang])

  const monthBars = useCallback((k: Tokens) => (cur ? catBars(k, lang, cur, cats) : {}), [cur, cats, lang])
  const topics = useCallback((k: Tokens) => {
    if (!cur) return {}
    const ks = meta.news_topics
    return driverBarsOption(k, { lang, keys: ks, labels: ks.map(x => topicLabel(rules, x, lang)), vals: ks.map(x => (cur as unknown as Row)[`topic_${x}`] ?? 0), colors: ks.map(() => k.cat('news')), left: 110, ticks: 2 })
  }, [cur, meta.news_topics, rules, lang])

  const onClick = useCallback((p: { name?: string }) => { if (p.name) setMonth(p.name) }, [setMonth])

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="toolbar">
        <Seg value={h} onChange={setH} label={t('horizon', lang)} options={[{ v: '1', l: t('h1', lang) }, { v: '3', l: t('h3', lang) }]} />
        <RangePicker months={months} range={range} onChange={setRange} />
      </div>
      <Panel title={t('driversOverTime', lang)} note={t('driversOverTimeNote', lang)}>
        <Chart option={overTime} label={t('driversOverTime', lang)} onClick={onClick} />
      </Panel>
      <div className="grid g-2e">
        <Panel title={`${t('driversMonth', lang)}: ${fmtMonth(month, lang)}`} note={cur?.period === 'training' ? t('driversInSample', lang) : undefined}>
          {cur ? <Chart option={monthBars} className="chart short" label={t('driversMonth', lang)} /> : <p className="muted">{t('noDrivers', lang)}</p>}
        </Panel>
        <Panel title={t('importance', lang)} note={t('importanceNote', lang)}><Chart option={importance} className="chart short" label={t('importance', lang)} /></Panel>
      </div>
      <div className="grid g-3">
        <AISummary sums={sums} viewKey={`drivers|${month}|m${h}`} rangeKind="drivers" rangeSuffix={`|m${h}`} />
        <Panel title={t('topicsTitle', lang)}>{cur ? <Chart option={topics} className="chart short" label={t('topicsTitle', lang)} /> : <p className="muted">{t('noDrivers', lang)}</p>}</Panel>
        <Recommendation rules={rules} rid={cur?.rule} retrospective={cur?.rule_type === 'retrospective'} sub={h === '3' ? t('recFor3', lang) : undefined} />
      </div>
    </div>
  )
}
