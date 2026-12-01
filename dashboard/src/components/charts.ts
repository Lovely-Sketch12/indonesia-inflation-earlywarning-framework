import { base, axis, type Tokens } from './Chart'
import { t, fmtMonth, fmtPct, CAT_LABEL, type Lang } from '../i18n'
import { monthKey, monthsBetween, type Forecast, type Inflation, type DriverMonth } from '../data'

/** Actual vs fixed-origin forecast with the 80% band (one horizon, one model). */
export function fvaOption(k: Tokens, o: { lang: Lang; range: [string, string]; fc: Forecast[]; infl: Map<string, Inflation>; h: 1 | 3; mark?: string; trainEnd: string }) {
  const { lang, range, fc, infl, h, mark, trainEnd } = o
  const ms = monthsBetween(range[0], range[1])
  const fo = new Map(fc.filter(f => f.target === `m${h}` && f.fixed_origin).map(f => [monthKey(f.target_month), f]))
  const act = ms.map(m => infl.get(m)?.mtm ?? null)
  const pred = ms.map(m => fo.get(m)?.pred ?? null)
  const lo = ms.map(m => fo.get(m)?.pi_low ?? null)
  const width = ms.map(m => { const f = fo.get(m); return f ? f.pi_high - f.pi_low : null })
  const ax = axis(k)
  const train = ms.filter(m => m < trainEnd)
  return {
    ...base(k),
    grid: { left: 52, right: 18, top: 36, bottom: 62 },
    legend: { ...base(k).legend, top: 0, left: 0, data: [t('seriesActual', lang), t('seriesForecast', lang), t('seriesBand', lang)] },
    tooltip: {
      ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: k.mu } },
      formatter: (ps: { dataIndex: number }[]) => {
        const i = ps[0].dataIndex, f = fo.get(ms[i])
        const rows = [`<b>${fmtMonth(ms[i], lang)}</b>`, `${t('seriesActual', lang)}: ${fmtPct(act[i], lang)}%`]
        if (f) rows.push(`${t('seriesForecast', lang)}: ${fmtPct(f.pred, lang)}%`, `${t('seriesBand', lang)}: ${fmtPct(f.pi_low, lang)}% ${t('to', lang)} ${fmtPct(f.pi_high, lang)}%`, `${t(f.warning, lang)}, ${t('pHigh', lang)} ${Math.round(f.p_High * 100)}%`)
        return rows.join('<br/>')
      },
    },
    xAxis: { type: 'category', data: ms, boundaryGap: false, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01') || ms.length <= 24, formatter: (v: string) => (ms.length <= 24 ? fmtMonth(v, lang).slice(0, 3) + ' ' + v.slice(2, 4) : v.slice(0, 4)) } },
    yAxis: { type: 'value', name: t('axisMtM', lang), nameLocation: 'middle', nameGap: 38, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 1, false) } },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: k.line, textStyle: { color: k.mu }, labelFormatter: (_: number, v: string) => fmtMonth(v, lang) }],
    series: [
      { name: 'lo', type: 'line', data: lo, stack: 'band', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, silent: true, tooltip: { show: false } },
      { name: t('seriesBand', lang), type: 'line', data: width, stack: 'band', stackStrategy: 'all', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: k.band }, itemStyle: { color: k.band }, silent: true },
      { name: t('seriesForecast', lang), type: 'line', data: pred, symbol: 'circle', symbolSize: 5, showSymbol: false, lineStyle: { width: 2, color: k.forecast }, itemStyle: { color: k.forecast } },
      { name: t('seriesActual', lang), type: 'line', data: act, symbol: 'circle', symbolSize: 5, showSymbol: false, lineStyle: { width: 2, color: k.actual }, itemStyle: { color: k.actual },
        markArea: train.length ? { silent: true, itemStyle: { color: k.line }, data: [[{ xAxis: train[0] }, { xAxis: train[train.length - 1] }]] } : undefined,
        markLine: mark && ms.includes(mark) ? { symbol: 'none', silent: true, lineStyle: { color: k.gold, type: 'dashed' }, label: { show: false }, data: [{ xAxis: mark }] } : undefined },
    ],
  }
}

/** Diverging bars of driver contributions for one target month. */
export function driverBarsOption(k: Tokens, o: { lang: Lang; keys: string[]; labels: string[]; vals: number[]; colors: string[]; left?: number; ticks?: number }) {
  const { lang, labels, vals, colors, left = 160, ticks = 4 } = o
  const ax = axis(k)
  return {
    ...base(k),
    grid: { left, right: 64, top: 8, bottom: 40 },
    tooltip: { ...base(k).tooltip, trigger: 'item', formatter: (p: { dataIndex: number }) => `${labels[p.dataIndex]}: <b>${fmtPct(vals[p.dataIndex], lang, 3)} pp</b>` },
    xAxis: { type: 'value', name: t('axisPp', lang), nameLocation: 'middle', nameGap: 26, splitNumber: ticks, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmtPct(v, lang, 3) } },
    yAxis: { type: 'category', data: labels, inverse: true, ...ax, splitLine: { show: false } },
    series: [{
      type: 'bar', barWidth: 14, data: vals.map((v, i) => ({ value: v, itemStyle: { color: colors[i], borderRadius: v >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })),
      label: { show: true, position: 'right', color: k.tx, fontSize: 11, formatter: (p: { value: number }) => fmtPct(p.value, lang, 3) },
      markLine: { symbol: 'none', silent: true, lineStyle: { color: k.mu }, label: { show: false }, data: [{ xAxis: 0 }] },
    }],
  }
}
export const catBars = (k: Tokens, lang: Lang, d: DriverMonth, cats: string[]) =>
  driverBarsOption(k, { lang, keys: cats, labels: cats.map(c => CAT_LABEL[c][lang]), vals: cats.map(c => (d as unknown as Record<string, number>)[c]), colors: cats.map(c => k.cat(c)) })
