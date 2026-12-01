import { useCallback, useMemo } from 'react'
import { useApp } from '../state'
import { t, fmtMonth, fmtDate, fmtPct, type Lang } from '../i18n'
import { monthKey, type Meta, type Forecast, type Inflation, type DriverMonth, type Rules, type Summaries } from '../data'
import Chart, { type Tokens } from '../components/Chart'
import { fvaOption, catBars } from '../components/charts'
import { LevelBadge } from '../components/Shell'
import { RangePicker, useRange } from '../components/ui'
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
  const [range, setRange] = useRange(months)

  const fva = useCallback((k: Tokens) => fvaOption(k, { lang, range, fc: locked, infl: inflBy, h: 1, mark: month, trainEnd: monthKey(meta.validation_start) }),
    [range, locked, inflBy, lang, month, meta.validation_start])
  const drivers = useCallback((k: Tokens) => (drv ? catBars(k, lang, drv, meta.driver_categories) : {}), [drv, meta.driver_categories, lang])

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
            <RangePicker months={months} range={range} onChange={setRange} />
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
