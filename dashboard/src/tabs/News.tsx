import { useCallback, useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { useApp } from '../state'
import { t, fmtMonth, fmtDate, fmtPct } from '../i18n'
import { useData, monthKey, decode, type Meta, type Rules, type Summaries } from '../data'
import Chart, { base, axis, type Tokens } from '../components/Chart'
import { Seg, Panel, RangePicker, useRange, GROUP_LABEL, topicLabel } from '../components/ui'
import AISummary from '../components/AISummary'

interface Item { k: string; cur: number; base: number | null; pct: number | null; n?: number }
interface Spike { m: string; set: 'rel' | 'kw'; group: string; days: number; total: Item; by_group?: Item[]; by_topic: Item[]; domains: Item[] }
interface Headline { dt: string; group: string; domain: string; title: string; url: string; lang: string; topics: string[] }
interface Digest { m: string; n: number; terms: { k: string; n: number }[]; topics: { k: string; n: number }[]; titles: { title: string; domain: string; url: string; lang: string; dt: string }[] }
interface NewsMonth { month: string; group: string; sent_smooth_rel: number | null; sent_smooth_kw: number | null }
type Bundle = [Spike[], { recent: Headline[]; monthly: Headline[] }, Digest[], NewsMonth[]]

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined)

export default function News({ meta, rules, sums }: { meta: Meta; rules: Rules; sums: Summaries }) {
  const { lang, month } = useApp()
  const { data } = useData<Bundle>('spikes.json', 'headlines.json', 'news_digest.json', 'news_monthly.json')
  const [set, setSet] = useState<'rel' | 'kw'>('rel')
  const [group, setGroup] = useState<'all' | 'global' | 'national' | 'id_related'>('all')
  const [topic, setTopic] = useState<string>('all')
  const sp = useMemo(() => (data ? data[0].filter(s => s.set === set && s.group === group) : []), [data, set, group])
  const months = useMemo(() => sp.map(s => s.m), [sp])
  const [range, setRange] = useRange(months)
  const cur = sp.find(s => s.m === month)
  const dg = data?.[2].find(d => d.m === month)

  const value = (s: Spike) => (topic === 'all' ? s.total : s.by_topic.find(x => x.k === topic))
  const volume = useCallback((k: Tokens) => {
    const z = sp.filter(s => s.m >= range[0] && s.m <= range[1])
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 16, bottom: 62 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps: { dataIndex: number }[]) => {
        const s = z[ps[0].dataIndex], v = value(s)
        return `<b>${fmtMonth(s.m, lang)}</b> (${s.days} d)<br/>${t('axisArticles', lang)}: ${(v?.cur ?? 0).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { maximumFractionDigits: 1 })}<br/>${t('axisChange', lang)}: ${v?.pct == null ? '–' : fmtPct(v.pct * 100, lang, 0) + '%'}`
      } },
      xAxis: { type: 'category', data: z.map(s => s.m), ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', name: t('axisArticles', lang), nameLocation: 'middle', nameGap: 38, ...ax },
      dataZoom: [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: k.line, textStyle: { color: k.mu }, labelFormatter: (_: number, v: string) => fmtMonth(v, lang) }],
      series: [{ type: 'bar', barCategoryGap: '20%', data: z.map(s => ({ value: value(s)?.cur ?? 0, itemStyle: { color: s.m === month ? k.gold : k.cat('news'), borderRadius: [3, 3, 0, 0] } })) }],
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, range, topic, month, lang])

  const changeBars = useCallback((items: Item[], label: (k: string) => string) => (k: Tokens) => {
    const z = items.filter(i => i.pct != null).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0)).slice(0, 8)
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 130, right: 54, top: 6, bottom: 34 },
      tooltip: { ...base(k).tooltip, trigger: 'item', formatter: (p: { dataIndex: number }) => { const i = z[p.dataIndex]; return `${label(i.k)}<br/>${fmtPct((i.pct ?? 0) * 100, lang, 0)}%<br/>${i.cur.toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { maximumFractionDigits: 1 })} / ${lang === 'id' ? 'hari' : 'day'}` } },
      xAxis: { type: 'value', name: t('axisChange', lang), nameLocation: 'middle', nameGap: 22, splitNumber: 3, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => `${Math.round(v * 100)}%` } },
      yAxis: { type: 'category', inverse: true, data: z.map(i => label(i.k)), ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, width: 120, overflow: 'truncate' } },
      series: [{ type: 'bar', barWidth: 12, data: z.map(i => ({ value: i.pct, itemStyle: { color: (i.pct ?? 0) >= 0 ? k.cat('news') : k.cat('persistence'), borderRadius: (i.pct ?? 0) >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })),
        label: { show: true, position: 'right', color: k.tx, fontSize: 11, formatter: (p: { value: number }) => `${fmtPct(p.value * 100, lang, 0)}%` } }],
    }
  }, [lang])
  const gBars = useMemo(() => changeBars(cur?.by_group ?? [], x => GROUP_LABEL[x]?.[lang] ?? x), [cur, changeBars, lang])
  const tBars = useMemo(() => changeBars(cur?.by_topic ?? [], x => topicLabel(rules, x, lang)), [cur, changeBars, rules, lang])
  const oBars = useMemo(() => changeBars(cur?.domains ?? [], x => x), [cur, changeBars])

  const sentiment = useCallback((k: Tokens) => {
    const nm = (data?.[3] ?? []).filter(r => { const m = monthKey(r.month); return m >= range[0] && m <= range[1] })
    const ms = [...new Set(nm.map(r => monthKey(r.month)))]
    const gs = ['global', 'national', 'id_related']
    const col = { global: k.cat('persistence'), national: k.cat('news'), id_related: k.cat('seasonal') } as Record<string, string>
    const ax = axis(k)
    return {
      ...base(k),
      grid: { left: 52, right: 18, top: 36, bottom: 30 },
      legend: { ...base(k).legend, top: 0, left: 0 },
      tooltip: { ...base(k).tooltip, trigger: 'axis', valueFormatter: (v: number) => (v == null ? '–' : fmtPct(v, lang, 2)) },
      xAxis: { type: 'category', data: ms, ...ax, splitLine: { show: false }, axisLabel: { ...ax.axisLabel, interval: (_: number, v: string) => v.endsWith('-01'), formatter: (v: string) => v.slice(0, 4) } },
      yAxis: { type: 'value', name: t('axisSentiment', lang), nameLocation: 'middle', nameGap: 38, ...ax },
      series: gs.map(g => ({ name: GROUP_LABEL[g][lang], type: 'line', showSymbol: false, lineStyle: { width: 2, color: col[g] }, itemStyle: { color: col[g] },
        data: ms.map(m => { const r = nm.find(x => monthKey(x.month) === m && x.group === g); return r ? (set === 'rel' ? r.sent_smooth_rel : r.sent_smooth_kw) : null }) })),
    }
  }, [data, range, set, lang])

  const heads = useMemo(() => {
    if (!data) return []
    const pool = month === monthKey(meta.news_end) ? [...data[1].recent, ...data[1].monthly.filter(x => x.dt.slice(0, 7) === month)] : data[1].monthly.filter(x => x.dt.slice(0, 7) === month)
    const seen = new Set<string>()
    return pool.filter(x => (group === 'all' || x.group === group) && (topic === 'all' || x.topics.includes(topic)))
      .filter(x => !seen.has(x.url) && seen.add(x.url)).slice(0, 60)
  }, [data, month, group, topic, meta.news_end])

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div className="toolbar">
        <Seg value={set} onChange={setSet} label={t('newsSet', lang)} options={[{ v: 'rel', l: t('setRel', lang) }, { v: 'kw', l: t('setKw', lang) }]} />
        <Seg value={group} onChange={setGroup} label={t('group', lang)} options={(['all', 'global', 'national', 'id_related'] as const).map(g => ({ v: g, l: GROUP_LABEL[g][lang] }))} />
        <select aria-label={t('topic', lang)} value={topic} onChange={e => setTopic(e.target.value)}>
          <option value="all">{t('allTopics', lang)}</option>
          {meta.news_topics.map(x => <option key={x} value={x}>{topicLabel(rules, x, lang)}</option>)}
        </select>
        {months.length > 0 && <RangePicker months={months} range={range} onChange={setRange} />}
      </div>
      {!data ? <div className="panel placeholder"><p className="muted">{t('loading', lang)}</p></div> : (
        <>
          <div className="grid g-2">
            <Panel title={t('volumeTitle', lang)} note={t('volumeNote', lang)}><Chart option={volume} className="chart short" label={t('volumeTitle', lang)} /></Panel>
            <AISummary sums={sums} viewKey={`news|${month}`} rangeKind="news" />
          </div>
          <Panel title={`${t('spikeTitle', lang)}: ${fmtMonth(month, lang)}`} note={t('spikeNote', lang)}>
            <div className="grid g-3">
              <div><h3>{t('byGroup', lang)}</h3><Chart option={gBars} className="chart short" label={t('byGroup', lang)} /></div>
              <div><h3>{t('byTopic', lang)}</h3><Chart option={tBars} className="chart short" label={t('byTopic', lang)} /></div>
              <div><h3>{t('byOutlet', lang)}</h3><Chart option={oBars} className="chart short" label={t('byOutlet', lang)} /></div>
            </div>
          </Panel>
          <div className="grid g-2e">
            <Panel title={t('digestTitle', lang)} note={t('digestNote', lang)}>
              {dg ? (
                <>
                  <h3>{t('digestWords', lang)}</h3>
                  <div className="words">{dg.terms.map(w => <span className="chip" key={w.k}>{w.k} <span className="muted">{w.n}</span></span>)}</div>
                  <ul className="hl">{dg.titles.map(x => (
                    <li key={x.url}><a href={safeUrl(x.url)} target="_blank" rel="noopener noreferrer">{decode(x.title)} <ExternalLink size={12} aria-hidden="true" /></a>
                      <div className="meta">{x.domain}, {fmtDate(x.dt, lang)}</div></li>))}</ul>
                </>
              ) : <p className="muted">{t('noHeadlines', lang)}</p>}
            </Panel>
            <Panel title={t('headlinesTitle', lang)} note={t('headlinesNote', lang)}>
              {heads.length ? <ul className="hl">{heads.map(x => (
                <li key={x.url}><a href={safeUrl(x.url)} target="_blank" rel="noopener noreferrer">{decode(x.title)} <ExternalLink size={12} aria-hidden="true" /></a>
                  <div className="meta">{x.domain}, {GROUP_LABEL[x.group]?.[lang] ?? x.group}, {fmtDate(x.dt, lang)}</div></li>))}</ul>
                : <p className="muted">{t('noHeadlines', lang)}</p>}
            </Panel>
          </div>
          <Panel title={t('sentimentTitle', lang)}><Chart option={sentiment} className="chart short" label={t('sentimentTitle', lang)} /></Panel>
        </>
      )}
    </div>
  )
}
