import { useCallback, useMemo, useState } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtDate, fmtPct, CAT_LABEL, type Lang } from '../i18n'
import { monthKey, monthsBetween, type Meta, type Forecast, type Inflation, type DriverMonth, type Rules, type Summaries } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { LevelBadge, MonthPicker } from '../components/Shell'
import AISummary from '../components/AISummary'
import Recommendation from '../components/Recommendation'

interface Props { meta: Meta; fc: Forecast[]; infl: Inflation[]; dm: DriverMonth[]; rules: Rules; sums: Summaries }

function Outlook({ f, h, lang, training }: { f?: Forecast; h: 1 | 3; lang: Lang; training: boolean }) {
  return (
    <section className="panel" aria-label={t(h === 1 ? 'm1' : 'm3', lang)}>
      <div className="panel-head"><h2>{t(h === 1 ? 'm1' : 'm3', lang)}</h2>{f && <LevelBadge level={f.warning} lang={lang} />}</div>
      {f ? (
        <>
          <div className="muted small">{t('forTarget', lang)} {fmtMonth(f.target_month, lang)}, {t('madeOn', lang)} {fmtDate(f.date, lang)}</div>
          <div className="big" style={{ marginTop: 8 }}>{fmtPct(f.pred, lang)}<span className="muted" style={{ fontSize: 16 }}> % MtM</span></div>
          <div className="probbar" role="img" aria-label={`${t('Low', lang)} ${Math.round(f.p_Low * 100)}%, ${t('Medium', lang)} ${Math.round(f.p_Medium * 100)}%, ${t('High', lang)} ${Math.round(f.p_High * 100)}%`}>
            <span style={{ width: `${f.p_Low * 100}%`, background: 'var(--low)' }} />
            <span style={{ width: `${f.p_Medium * 100}%`, background: 'var(--medium)' }} />
            <span style={{ width: `${f.p_High * 100}%`, background: 'var(--high)' }} />
          </div>
          <div className="problegend">
            <span>{t('Low', lang)} {Math.round(f.p_Low * 100)}%</span><span>{t('Medium', lang)} {Math.round(f.p_Medium * 100)}%</span><span>{t('High', lang)} {Math.round(f.p_High * 100)}%</span>
          </div>
          <dl className="kv"><dt>{t('interval80', lang)}</dt><dd>{fmtPct(f.pi_low, lang)}% {t('to', lang)} {fmtPct(f.pi_high, lang)}%</dd></dl>
        </>
      ) : <p className="muted">{t(training ? 'trainingPeriod' : 'noOutlook', lang)}</p>}
    </section>
  )
}

export default function Overview({ meta, fc, infl, dm, rules, sums }: Props) {
  const { lang, month } = useApp()
  const locked = useMemo(() => fc.filter(f => f.model_key === 'locked'), [fc])
  const inflBy = useMemo(() => new Map(infl.map(r => [monthKey(r.month), r])), [infl])
  const asOf = meta.as_of
  const cur = inflBy.get(month)
  const released = !!(cur && cur.mtm !== null && cur.release && cur.release <= asOf)
  const isTraining = month < monthKey(meta.validation_start)
  // outlook: as known when the month's actual came out (or the latest forecast if not released)
  const outlookDay = useMemo(() => {
    const days = [...new Set(locked.map(f => f.date))].sort()
    if (released && cur?.release) return days.find(d => d >= cur.release!)
    return days.filter(d => d.slice(0, 7) === month).slice(-1)[0]
  }, [locked, released, cur, month])
  const out = (h: 1 | 3) => locked.find(f => f.date === outlookDay && f.target === `m${h}`)
  const first = locked.find(f => f.target === 'm1' && f.fixed_origin && monthKey(f.target_month) === month)
  const lastYear = inflBy.get(`${Number(month.slice(0, 4)) - 1}${month.slice(4)}`)
  const drv = dm.find(d => d.target === 'm1' && monthKey(d.target_month) === month)
  const rule = isTraining ? drv?.rule : out(1)?.rule
  const months = useMemo(() => infl.filter(r => r.mtm !== null).map(r => monthKey(r.month)), [infl])
  const [range, setRange] = useState<[string, string]>(() => [months[0], months[months.length - 1]])

  const fva = useCallback((k: Tokens) => {
    const ms = monthsBetween(range[0], range[1])
    const fo = new Map(locked.filter(f => f.target === 'm1' && f.fixed_origin).map(f => [monthKey(f.target_month), f]))
    const act = ms.map(m => inflBy.get(m)?.mtm ?? null)
    const pred = ms.map(m => fo.get(m)?.pred ?? null)
    const lo = ms.map(m => fo.get(m)?.pi_low ?? null)
    const width = ms.map(m => { const f = fo.get(m); return f ? f.pi_high - f.pi_low : null })
    const trainEnd = monthKey(meta.validation_start)
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 36, bottom: 62 },
      legend: { ...base(k).legend, top: 0, left: 0, data: [t('seriesActual', lang), t('seriesForecast', lang), t('seriesBand', lang)] },
      tooltip: {
        ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: k.mu } },
        formatter: (ps: { dataIndex: number }[]) => {
          const i = ps[0].dataIndex
          const f = fo.get(ms[i])
          const rows = [`<b>${fmtMonth(ms[i], lang)}</b>`, `${t('seriesActual', lang)}: ${fmtPct(act[i], lang)}%`]
          if (f) rows.push(`${t('seriesForecast', lang)}: ${fmtPct(f.pred, lang)}%`, `${t('seriesBand', lang)}: ${fmtPct(f.pi_low, lang)}% ${t('to', lang)} ${fmtPct(f.pi_high, lang)}%`, `${t(f.warning, lang)}, ${t('pHigh', lang)} ${Math.round(f.p_High * 100)}%`)
          return rows.join('<br/>')
        },
      },
      xAxis: { type: 'category', data: ms, boundaryGap: false, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, formatter: (v: string) => v.slice(5) === '01' ? v.slice(0, 4) : '' , interval: 0 } },
      yAxis: { type: 'value', name: t('axisMtM', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 1, false) } },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: k.line, textStyle: { color: k.mu }, labelFormatter: (_: number, v: string) => fmtMonth(v, lang) }],
      series: [
        { name: 'lo', type: 'line', data: lo, stack: 'band', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, silent: true, tooltip: { show: false } },
        { name: t('seriesBand', lang), type: 'line', data: width, stack: 'band', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: k.band }, itemStyle: { color: k.band }, silent: true },
        { name: t('seriesForecast', lang), type: 'line', data: pred, symbol: 'circle', symbolSize: 5, showSymbol: false, lineStyle: { width: 2, color: k.forecast }, itemStyle: { color: k.forecast } },
        { name: t('seriesActual', lang), type: 'line', data: act, symbol: 'circle', symbolSize: 5, showSymbol: false, lineStyle: { width: 2, color: k.actual }, itemStyle: { color: k.actual },
          markArea: ms[0] < trainEnd ? { silent: true, itemStyle: { color: k.line }, data: [[{ xAxis: ms[0] }, { xAxis: ms.filter(m => m < trainEnd).slice(-1)[0] }]] } : undefined,
          markLine: { symbol: 'none', silent: true, lineStyle: { color: k.gold, type: 'dashed' }, label: { show: false }, data: [{ xAxis: month }] } },
      ],
    }
  }, [range, locked, inflBy, lang, month, meta.validation_start])

  const drivers = useCallback((k: Tokens) => {
    if (!drv) return {}
    const cats = meta.driver_categories
    const vals = cats.map(c => (drv as unknown as Record<string, number>)[c])
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 150, right: 56, top: 8, bottom: 40 },
      tooltip: { ...base(k).tooltip, trigger: 'item', formatter: (p: { dataIndex: number }) => `${CAT_LABEL[cats[p.dataIndex]][lang]}: <b>${fmtPct(vals[p.dataIndex], lang, 3)} pp</b>` },
      xAxis: { type: 'value', name: t('axisPp', lang), nameLocation: 'middle', nameGap: 26, splitNumber: 4, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 3) } },
      yAxis: { type: 'category', data: cats.map(c => CAT_LABEL[c][lang]), inverse: true, ...ax, splitLine: { show: false } },
      series: [{
        type: 'bar', barWidth: 14, data: vals.map((v, i) => ({ value: v, itemStyle: { color: k.cat(cats[i]), borderRadius: v >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })),
        label: { show: true, position: 'right', color: k.tx, fontSize: 11, formatter: (p: { value: number }) => fmtPct(p.value, lang, 2) },
        markLine: { symbol: 'none', silent: true, lineStyle: { color: k.mu }, label: { show: false }, data: [{ xAxis: 0 }] },
      }],
    }
  }, [drv, meta.driver_categories, lang])

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="grid g-hero">
        <section className="panel" aria-labelledby="now-h">
          <div className="panel-head"><h2 id="now-h">{t('conditionOf', lang)} {fmtMonth(month, lang)}</h2>{released && <LevelBadge level={cur!.level} lang={lang} />}</div>
          <div className="muted small">{t('actual', lang)}</div>
          <div className="big" style={{ marginTop: 6 }}>{released ? <>{fmtPct(cur!.mtm, lang)}<span className="muted" style={{ fontSize: 16 }}> %</span></> : <span style={{ fontSize: 22 }}>{t('notReleased', lang)}</span>}</div>
          <dl className="kv">
            {released && <><dt>{t('released', lang)}</dt><dd>{fmtDate(cur!.release!, lang)}</dd></>}
            {lastYear?.mtm != null && <><dt>{t('sameMonthLastYear', lang)}</dt><dd>{fmtPct(lastYear.mtm, lang)}%</dd></>}
            {first && <><dt>{t('firstForecast', lang)}</dt><dd>{fmtPct(first.pred, lang)}% <LevelBadge level={first.warning} lang={lang} /></dd></>}
            {first && released && <><dt>{t('error', lang)}</dt><dd>{fmtPct(first.pred - cur!.mtm!, lang)} pp</dd></>}
          </dl>
          {isTraining && <p className="note">{t('trainingPeriod', lang)}</p>}
        </section>
        <Outlook f={isTraining ? undefined : out(1)} h={1} lang={lang} training={isTraining} />
        <Outlook f={isTraining ? undefined : out(3)} h={3} lang={lang} training={isTraining} />
      </div>
      <div className="grid g-2">
        <AISummary sums={sums} viewKey={`overview|${month}`} rangeKind="overview" />
        <Recommendation rules={rules} rid={rule} retrospective={isTraining} />
      </div>
      <div className="grid g-2">
        <section className="panel" aria-labelledby="fva-h">
          <div className="panel-head">
            <h2 id="fva-h">{t('fvaTitle', lang)}</h2>
            <div className="range">
              <span className="muted small">{t('from', lang)}</span>
              <MonthPicker value={range[0]} months={months.filter(m => m <= range[1])} onChange={m => setRange([m, range[1]])} label={t('from', lang)} />
              <span className="muted small">{t('to', lang)}</span>
              <MonthPicker value={range[1]} months={months.filter(m => m >= range[0])} onChange={m => setRange([range[0], m])} label={t('to', lang)} />
            </div>
          </div>
          <Chart option={fva} label={t('fvaTitle', lang)} />
          <p className="note">{t('fvaNote', lang)}</p>
        </section>
        <section className="panel" aria-labelledby="drv-h">
          <div className="panel-head"><h2 id="drv-h">{t('driversTitle', lang)}</h2></div>
          {drv ? <Chart option={drivers} className="chart short" label={t('driversTitle', lang)} /> : <p className="muted">{t('noDrivers', lang)}</p>}
          {drv?.period === 'training' && <p className="note">{t('driversInSample', lang)}</p>}
        </section>
      </div>
    </div>
  )
}
