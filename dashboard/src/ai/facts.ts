// Facts for a free date range: a port of Step 14 section 2b (same rules, same wording), so the in-browser AI sees
// exactly what the Colab AI saw for the preset ranges.
import { load, type Meta, type Forecast, type Inflation, type DriverMonth, type Rules, type Summaries } from '../data'

export type RangeKind = 'overview' | 'projection' | 'drivers' | 'news' | 'macro'
type Row = Record<string, unknown>
interface Item { k: string; cur: number; pct: number | null; n?: number }
interface Spike { m: string; set: string; group: string; total: Item; by_group?: Item[]; by_topic: Item[]; domains: Item[] }
interface Digest { m: string; terms: { k: string; n: number }[]; topics: { k: string; n: number }[] }
interface MacroD { date: string; usd_idr: number | null; brent_usd: number | null }
interface MacroM { month: string; bi_rate: number | null; bi_rate_release: string | null; m2_yoy_pct: number | null; m2_release: string | null }

const isNum = (v: unknown): v is number => typeof v === 'number' && !Number.isNaN(v)
export const f2 = (v: unknown) => (isNum(v) ? (v >= 0 ? '+' : '') + v.toFixed(2) : 'n/a')
const pc = (v: unknown) => (isNum(v) ? `${(100 * v).toFixed(0)}%` : 'n/a')
const mo = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`
const sgn = (v: number, d: number) => (v >= 0 ? '+' : '') + v.toFixed(d)
/** Python-style rounding: exact halves go to the even neighbour (16230.5 -> 16230), as in Step 14. */
const roundEven = (v: number) => { const f = Math.floor(v), d = v - f; return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(v) }
const thou = (v: number) => roundEven(v).toLocaleString('en-US')
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
const ym = (iso: string) => iso.slice(0, 7)
/** pandas value_counts: count descending, ties in first-seen order */
const counts = (a: string[]) => {
  const m = new Map<string, number>()
  a.forEach(x => m.set(x, (m.get(x) ?? 0) + 1))
  return [...m.entries()].sort((x, y) => y[1] - x[1])
}
const monthEnd = (m: string) => { const [y, mm] = m.split('-').map(Number); return new Date(Date.UTC(y, mm, 0)).toISOString().slice(0, 10) }

export interface Ctx {
  meta: Meta; fc: Forecast[]; infl: Inflation[]; dm: DriverMonth[]; rules: Rules; br: NonNullable<Summaries['browser']>
  spk: Spike[]; dg: Map<string, Digest>; mday: MacroD[]; mmon: MacroM[]
  news: Map<string, { en: string; id: string }>                 // first sentence of each month's LLM news summary (Step 14 stage 1)
}
const clean = (t: string) => t.replace(/["\s]+/g, ' ').trim()
const firstSentence = (t: string) => { const x = clean(t).split(/(?<=[.!?])\s+/)[0]; return x.length <= 220 ? x.replace(/\.+$/, '') : x.slice(0, 217).replace(/\s+\S*$/, '') + '...' }
const nextM = (iso: string) => { const [y, m] = iso.slice(0, 7).split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}` }
const move = (a: number, b: number) => (b - a > 0.005 ? 'rose' : b - a < -0.005 ? 'fell' : 'unchanged')
let ctxP: Promise<Ctx> | null = null
export function context(): Promise<Ctx> {
  ctxP ??= Promise.all([
    load<Meta>('meta.json'), load<Forecast[]>('forecasts.json'), load<Inflation[]>('inflation.json'), load<DriverMonth[]>('drivers_monthly.json'),
    load<Rules>('rules/policy_rules.json'), load<Summaries>('summaries/summaries.json'), load<Spike[]>('spikes.json'), load<Digest[]>('news_digest.json'),
    load<{ daily: MacroD[]; monthly: MacroM[] }>('macro.json'),
  ]).then(([meta, fc, infl, dm, rules, sums, spk, dg, mac]) => {
    if (!sums.browser) throw new Error('summaries.json has no browser block')
    const news = new Map<string, { en: string; id: string }>()
    for (const [k, v] of Object.entries(sums.summaries)) if (k.startsWith('news|') && v.source === 'llm') news.set(k.slice(5), { en: firstSentence(v.en), id: firstSentence(v.id) })
    return { meta, fc, infl, dm, rules, br: sums.browser, spk, dg: new Map(dg.map(d => [d.m, d])), mday: mac.daily, mmon: mac.monthly, news }
  })
  return ctxP
}

export function ruleText(rules: Rules, rid: string, lang: 'id' | 'en') {
  const p = rid.split('-')
  const f = (o: Rules['areas'], id: string) => Object.values(o).find(v => v.id === id)!
  const lv = f(rules.intensity, p[0]), ar = f(rules.areas, p[1])
  let tx = `${lang === 'id' ? lv.text_id : lv.text_en} ${lang === 'id' ? ar.label_id : ar.label_en}: ${lang === 'id' ? ar.text_id : ar.text_en}`
  if (lang === 'id') tx = tx.replace('driver dominan', 'penggerak dominan')
  if (p[2]) { const tp = f(rules.topics, p[2]); tx += ` ${lang === 'id' ? tp.label_id : tp.label_en}: ${lang === 'id' ? tp.text_id : tp.text_en}` }
  return tx
}

export function rangeFacts(c: Ctx, kind: RangeKind, s: string, e: string, h: 1 | 3 = 1): string[] {
  const { meta, fc, infl, dm, rules, br } = c
  const AS_OF = meta.as_of, P = meta.spike_threshold, MAT = br.materiality_pp
  const CAT = br.cat_en, GRP = br.grp
  const AL = (k: string) => rules.areas[k]?.label_en ?? k
  const TL = (k: string) => rules.topics[k]?.label_en ?? k
  const inR = (iso: string | null | undefined) => !!iso && ym(iso) >= s && ym(iso) <= e
  const rel = new Map(infl.map(r => [ym(r.month), r]))
  const released = (m: string) => { const r = rel.get(ym(m)); return !!r && isNum(r.mtm) && !!r.release && r.release <= AS_OF }
  const head = [`range: ${mo(s)} to ${mo(e)}`]
  if (s < br.fc_start) head.push(`note: forecasts and warnings exist from ${mo(br.fc_start)}; earlier months are the training period`)
  const locked = (hh: number) => fc.filter(f => f.model_key === 'locked' && f.target === `m${hh}` && f.fixed_origin && inR(f.target_month))
  const dmv = (d: DriverMonth, k: string) => (d as unknown as Record<string, number>)[k]

  if (kind === 'overview') {
    const lines = [...head, `spike threshold: at or above ${sgn(P.p90, 2)}% MtM (P90 of ${P.window}); dip threshold: below ${sgn(P.p10, 2)}% MtM (P10)`]
    const iv = infl.filter(r => inR(r.month) && isNum(r.mtm) && !!r.release && r.release <= AS_OF)
    if (!iv.length) return [...lines, 'no released inflation in this range']
    const years = [...new Set(iv.map(r => r.month.slice(0, 4)))].sort()
    for (const y of years) {
      const g = iv.filter(r => r.month.startsWith(y))
      const mx = g.reduce((a, b) => (b.mtm! > a.mtm! ? b : a)), mn = g.reduce((a, b) => (b.mtm! < a.mtm! ? b : a))
      lines.push(`year ${y}: mean ${sgn(mean(g.map(r => r.mtm!)), 2)}% MtM over ${g.length} months; highest ${mo(mx.month)} ${f2(mx.mtm)}%; lowest ${mo(mn.month)} ${f2(mn.mtm)}%`)
    }
    let sp = iv.filter(r => r.mtm! >= P.p90 - 1e-9).map(r => ({ ...r, kind: 'spike' }))   // spike: at or above P90, as in Step 11b
    let dp = iv.filter(r => r.mtm! < P.p10).map(r => ({ ...r, kind: 'dip' }))
    if (iv.length > 24) {
      const per = <T extends Inflation>(a: T[], better: (x: T, y: T) => boolean) =>
        [...new Set(a.map(r => r.month.slice(0, 4)))].map(y => a.filter(r => r.month.startsWith(y)).reduce((x, b) => (better(b, x) ? b : x)))
      sp = per(sp, (b, x) => b.mtm! > x.mtm!); dp = per(dp, (b, x) => b.mtm! < x.mtm!)
    }
    const nb = [...sp, ...dp].sort((a, b) => a.month.localeCompare(b.month))
    const upDown = (m: string): [DriverMonth | undefined, string | null] => {
      const d = dm.find(x => x.target === 'm1' && ym(x.target_month) === ym(m))
      if (!d) return [undefined, null]
      const up = Object.keys(CAT).filter(k => dmv(d, k) >= MAT), dn = Object.keys(CAT).filter(k => dmv(d, k) <= -MAT)
      const u = up.sort((a, b) => dmv(d, b) - dmv(d, a) || b.localeCompare(a))[0], w = dn.sort((a, b) => dmv(d, a) - dmv(d, b) || a.localeCompare(b))[0]
      return [d, (u ? `upward ${CAT[u]} ${f2(dmv(d, u))} pp` : 'no material upward') + ', ' + (w ? `downward ${CAT[w]} ${f2(dmv(d, w))} pp` : 'no material downward')]
    }
    const used = new Map<string, string[]>()
    for (const r of nb) {
      const m = r.month
      const parts = [`${mo(m)}: actual ${f2(r.mtm)}% (${r.kind}, level ${r.level})`]
      const [d, ud] = upDown(m)
      if (d) {
        parts.push((d.period === 'training' ? 'drivers in-sample: ' : 'drivers: ') + ud)
        const v = d.base + Object.keys(CAT).reduce((a, k) => a + dmv(d, k), 0)
        parts.push(`model value ${f2(v)}% (outside the model ${f2(r.mtm! - v)} pp)`)
      }
      const ns = c.news.get(ym(m)), g = c.dg.get(ym(m))
      if (ns) parts.push(`news: ${ns.en}`)
      else if (g) parts.push(`news: topic ${g.topics.length ? TL(g.topics[0].k) : 'n/a'}, words ${g.terms.slice(0, 3).map(t => t.k).join(', ')}`)
      const z = fc.find(f => f.model_key === 'locked' && f.target === 'm1' && f.fixed_origin && ym(f.target_month) === ym(m))
      if (z) parts.push(`first forecast ${f2(z.pred)}%, warning ${z.warning}`)
      if (d?.rule) { parts.push(`rule ${d.rule}` + (d.rule_type === 'retrospective' ? ' (retrospective)' : '')); used.set(d.rule, [...(used.get(d.rule) ?? []), mo(m)]) }
      const n = nextM(m)
      if (released(n)) {
        const b = rel.get(n)!.mtm!, [, ud2] = upDown(n)
        parts.push(`next ${mo(n)}: ${f2(b)}% (${move(r.mtm!, b)}, change ${sgn(b - r.mtm!, 2)} pp)` + (ud2 ? `, ${ud2}` : ''))
      }
      lines.push('notable ' + parts.join('; '))
    }
    for (const [rid, ms] of [...used.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 5)) {
      const at = ms.slice(0, 6).join(', ') + (ms.length > 6 ? ' and others' : '')
      lines.push(`rule ${rid} in ${at} (EN): ${ruleText(rules, rid, 'en')}`, `rule ${rid} in ${at} (ID): ${ruleText(rules, rid, 'id')}`)
    }
    for (const hh of [1, 3]) {
      const k = locked(hh).filter(f => isNum(f.actual) && released(f.target_month))
      if (k.length) {
        let line = `m${hh} forecast vs actual (${k.length} months): mean absolute error ${mean(k.map(f => Math.abs(f.pred - f.actual!))).toFixed(2)} pp`
        const hi = k.filter(f => f.actual_level === 'High')
        if (hi.length) line += `; High months caught ${hi.filter(f => f.warning === 'High').length} of ${hi.length}`
        lines.push(line)
      }
    }
    lines.push('wording: actuals are released, so drivers and news may be described as apparent triggers (hedged); in-sample drivers and retrospective rules must be named as such')
    return lines
  }
  if (kind === 'projection') {
    const lines = [...head, `horizon: m${h}`]
    const z = locked(h), k = z.filter(f => isNum(f.actual))
    if (!k.length) return [...lines, 'no forecast with a released outcome in this range']
    const err = k.map(f => f.pred - f.actual!)
    const wi = err.reduce((bi, v, i) => (Math.abs(v) > Math.abs(err[bi]) ? i : bi), 0), w = k[wi]
    lines.push(`months with forecast and outcome: ${k.length}`, `mean absolute error: ${mean(err.map(Math.abs)).toFixed(2)} pp; RMSE: ${Math.sqrt(mean(err.map(v => v * v))).toFixed(2)} pp`,
      `mean error (forecast minus actual): ${sgn(mean(err), 2)} pp`, `largest miss: ${mo(w.target_month)} forecast ${f2(w.pred)}% vs actual ${f2(w.actual)}% (miss ${sgn(w.pred - w.actual!, 2)} pp)`,
      'warnings: ' + (['Low', 'Medium', 'High'] as const).map(x => `${x} ${z.filter(f => f.warning === x).length}`).join(', '))
    const hi = k.filter(f => f.actual_level === 'High')
    if (hi.length) lines.push(`High months caught: ${hi.filter(f => f.warning === 'High').length} of ${hi.length}`)
    return lines
  }
  if (kind === 'drivers') {
    const lines = [...head, `horizon: m${h}`]
    const d = dm.filter(x => x.target === `m${h}` && inR(x.target_month))
    if (!d.length) return [...lines, 'no driver data in this range']
    lines.push(`target months: ${d.length}`, ...Object.keys(CAT).map(k => `mean contribution ${CAT[k]}: ${f2(mean(d.map(x => dmv(x, k))))} pp`))
    const tops = Object.keys(rules.topics).map(t => [mean(d.map(x => dmv(x, `topic_${t}`) ?? 0)), t] as const).sort((a, b) => b[0] - a[0] || b[1].localeCompare(a[1])).slice(0, 2)
    tops.forEach(([v, t]) => lines.push(`mean news topic ${TL(t)}: ${f2(v)} pp`))
    lines.push('dominant driver counts: ' + counts(d.map(x => x.dominant)).map(([i, n]) => `${AL(i)} ${n}`).join(', '))
    lines.push('strongest downward driver counts: ' + counts(d.map(x => x.dominant_down)).map(([i, n]) => `${AL(i)} ${n}`).join(', '))
    const tr = d.filter(x => x.period === 'training').length
    if (tr) lines.push(`note: ${tr} months are in the training period (in-sample drivers, retrospective rules)`)
    for (const [i, n] of counts(d.map(x => x.rule).filter((x): x is string => !!x)).slice(0, 3)) lines.push(`rule ${i} (months: ${n}) (EN): ${ruleText(rules, i, 'en')}`, `rule ${i} (months: ${n}) (ID): ${ruleText(rules, i, 'id')}`)
    return lines
  }
  if (kind === 'news') {
    const lines = [...head]
    const z = c.spk.filter(x => x.set === 'rel' && x.group === 'all' && x.m >= s && x.m <= e)
    if (!z.length) return [...lines, 'no news data in this range']
    lines.push(`relevant articles per day: mean ${mean(z.map(x => x.total.cur)).toFixed(1)}`)
    const pz = z.filter(x => isNum(x.total.pct))
    if (pz.length) { const b = pz.reduce((a, x) => (x.total.pct! > a.total.pct! ? x : a)); lines.push(`largest monthly rise: ${mo(b.m)} (${pc(b.total.pct)} vs the previous 3 months)`) }
    const gm = new Map<string, number[]>()
    z.forEach(x => (x.by_group ?? []).forEach(g => gm.set(g.k, [...(gm.get(g.k) ?? []), g.cur])))
    ;[...gm.keys()].sort().forEach(k => lines.push(`group ${GRP[k] ?? k}: mean ${mean(gm.get(k)!).toFixed(1)} per day`))
    const tm = new Map<string, number[]>()
    z.forEach(x => x.by_topic.forEach(t => tm.set(t.k, [...(tm.get(t.k) ?? []), t.cur])))
    ;[...tm.entries()].map(([k, v]) => [k, mean(v)] as const).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([k, v]) => lines.push(`topic ${TL(k)}: mean ${v.toFixed(1)} per day`))
    for (const y of [...new Set(z.map(x => x.m.slice(0, 4)))].sort()) {
      const gs = z.filter(x => x.m.startsWith(y)).map(x => c.dg.get(x.m)).filter((g): g is Digest => !!g)
      if (!gs.length) continue
      const tc = new Map<string, number>()
      gs.forEach(g => g.terms.forEach(t => tc.set(t.k, (tc.get(t.k) ?? 0) + t.n)))
      const tt = counts(gs.flatMap(g => g.topics.slice(0, 1).map(t => t.k)))
      lines.push(`year ${y}: most frequent leading topic ${tt.length ? TL(tt[0][0]) : 'n/a'}; distinctive words ` + [...tc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]).join(', '))
    }
    const od = new Map<string, number>()
    z.forEach(x => x.domains.forEach(o => od.set(o.k, (od.get(o.k) ?? 0) + (o.n ?? 0))))
    ;[...od.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([k, v]) => lines.push(`outlet ${k}: ${v} articles (monthly top-10 lists)`))
    return lines
  }
  // macro
  const lines = [...head]
  const end = monthEnd(e) < AS_OF ? monthEnd(e) : AS_OF
  for (const [f, lab] of [['usd_idr', 'USD/IDR'], ['brent_usd', 'Brent']] as const) {
    const d = c.mday.filter(x => x.date >= `${s}-01` && x.date <= end && isNum(x[f]))
    if (!d.length) continue
    const a = d[0][f]!, b = d[d.length - 1][f]!, mx = Math.max(...d.map(x => x[f]!))
    lines.push(f === 'usd_idr' ? `${lab}: ${thou(a)} to ${thou(b)} (${sgn((b / a - 1) * 100, 1)}%), highest ${thou(mx)}`
      : `${lab}: ${a.toFixed(1)} to ${b.toFixed(1)} USD (${sgn((b / a - 1) * 100, 1)}%), highest ${mx.toFixed(1)}`)
  }
  const q = c.mmon.filter(x => inR(x.month) && !!x.bi_rate_release && x.bi_rate_release <= AS_OF && isNum(x.bi_rate))
  if (q.length) lines.push(`BI Rate: ${q[0].bi_rate!.toFixed(2)}% to ${q[q.length - 1].bi_rate!.toFixed(2)}% (rate changes: ${q.filter((x, i) => i > 0 && x.bi_rate !== q[i - 1].bi_rate).length})`)
  const m2 = c.mmon.filter(x => inR(x.month) && !!x.m2_release && x.m2_release <= AS_OF && isNum(x.m2_yoy_pct))
  if (m2.length) lines.push(`M2 growth year on year: ${sgn(m2[0].m2_yoy_pct!, 1)}% to ${sgn(m2[m2.length - 1].m2_yoy_pct!, 1)}%`)
  lines.push('model note: the locked model gives exchange-rate and monetary indicators zero weight (regularisation)')
  return lines
}
export type { Row }
