import { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, FileText, Cpu, Square, RotateCcw, Download as DlIcon } from 'lucide-react'
import { useApp } from '../state'
import { t, fmtMonth } from '../i18n'
import { monthsBetween, decode, type Summaries } from '../data'
import { RangePicker } from './ui'
import { context, rangeFacts, type RangeKind } from '../ai/facts'
import { numbersOk, template, factLines, contentCheck } from '../ai/check'
import * as AI from '../ai/engine'

interface Result { text: string; source: 'browser' | 'template'; model?: string; facts: string[]; note?: string; list?: string[] }
const results = new Map<string, Result>()            // in-memory: the same range is not written twice

/** AI summary panel: monthly mode (default, shown at once), preset ranges (written in Colab), or a free range (AI in the browser). */
export default function AISummary({ sums, viewKey, rangeKind, rangeSuffix = '' }: { sums: Summaries; viewKey: string; rangeKind?: RangeKind; rangeSuffix?: string }) {
  const { lang } = useApp()
  const [mode, setMode] = useState<'monthly' | 'range'>('monthly')
  const [preset, setPreset] = useState(sums.range_presets[0]?.id ?? '')
  const months = useMemo(() => monthsBetween('2015-02', sums.as_of.slice(0, 7)), [sums.as_of])
  const [free, setFree] = useState<[string, string]>([months[Math.max(0, months.length - 24)], months[months.length - 1]])
  const [st, setSt] = useState<AI.Status>({ s: 'checking' })
  const [live, setLive] = useState('')
  const [busy, setBusy] = useState(false)
  const [, bump] = useState(0)
  const br = sums.browser
  const abort = useRef<AbortController | null>(null)
  const h: 1 | 3 = rangeSuffix === '|m3' ? 3 : 1

  useEffect(() => AI.subscribe(setSt), [])
  useEffect(() => { if (mode === 'range' && preset === 'free' && st.s === 'checking') AI.check() }, [mode, preset, st.s])

  const p = sums.range_presets.find(x => x.id === preset)
  const match = sums.range_presets.find(x => x.start === free[0] && x.end === free[1])   // a free range equal to a preset uses the Colab text
  const isFree = mode === 'range' && preset === 'free' && !match
  const pre = mode === 'monthly' || !rangeKind ? sums.summaries[viewKey]
    : preset === 'free' ? (match ? sums.summaries[`range|${rangeKind}|${match.start}|${match.end}${rangeSuffix}`] : undefined)
      : p ? sums.summaries[`range|${rangeKind}|${p.start}|${p.end}${rangeSuffix}`] : undefined
  const fkey = `${rangeKind}|${free[0]}|${free[1]}${rangeSuffix}|${lang}`
  const res = isFree ? results.get(fkey) : undefined

  async function run() {
    if (!rangeKind || busy) return
    setBusy(true); setLive('')
    const done = () => { setBusy(false); setLive(''); bump(x => x + 1) }
    try {
      const c = await context()
      const facts = rangeFacts(c, rangeKind, free[0], free[1], h)
      const fallback = (note: string) => results.set(fkey, { text: template(facts, c.br, lang), source: 'template', facts, note, list: factLines(facts, c.br, lang) })
      if (st.s === 'unsupported' || st.s === 'error') { fallback(t('fbUnsupported', lang)); return done() }
      if (st.s !== 'ready' && !(await AI.prepare())) { fallback(t('fbLoad', lang)); return done() }
      abort.current = new AbortController()
      const system = `${c.br.system} Answer in ${lang === 'id' ? 'Bahasa Indonesia' : 'English'} only, as plain text without headings or JSON.`
      const user = `TASK: ${c.br.task[`range_${rangeKind}`]}\nFACTS:\n- ${facts.join('\n- ')}`
      const out = await AI.write(system, user, setLive, abort.current.signal)
      if (out.end === 'done' && out.text.trim()) {
        const chk = numbersOk(out.text, facts)
        const cc = chk.ok ? contentCheck(out.text, lang, facts) : null
        if (chk.ok && !cc) results.set(fkey, { text: out.text.trim(), source: 'browser', model: AI.currentModel(), facts })
        else if (!chk.ok) fallback(`${t('fbNumbers', lang)} ${chk.bad.slice(0, 4).join(', ')}`)
        else fallback(`${t('fbContent', lang)} (${cc})`)
      } else fallback(t(out.end === 'timeout' ? 'fbTimeout' : out.end === 'cancel' ? 'fbCancel' : 'fbError', lang))
    } catch {
      results.delete(fkey)
    }
    done()
  }
  const reset = () => { results.clear(); abort.current?.abort(); setLive(''); setBusy(false); setMode('monthly'); setPreset(sums.range_presets[0]?.id ?? '') }

  const chip = (src: 'llm' | 'template' | 'browser', model?: string) => (
    <div className="chip" title={src === 'llm' ? sums.model : model}>
      {src === 'template' ? <FileText size={13} aria-hidden="true" /> : src === 'browser' ? <Cpu size={13} aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
      {src === 'llm' ? t('sourceLlm', lang) : src === 'browser' ? `${t('sourceBrowser', lang)} (${model})` : t('sourceTemplate', lang)}
    </div>
  )
  const listBox = (l: string[]) => <ul className="factlist">{l.map((x, i) => <li key={i}>{x}</li>)}</ul>
  const factsBox = (f: string[]) => (
    <details className="facts"><summary>{t('factsUsed', lang)} ({f.length})</summary><ul>{f.map((x, i) => <li key={i}>{decode(x)}</li>)}</ul></details>
  )
  return (
    <section className="panel" aria-labelledby={`ai-${viewKey}`}>
      <div className="panel-head">
        <h2 id={`ai-${viewKey}`}><Sparkles size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} aria-hidden="true" />{t('aiTitle', lang)}</h2>
        {rangeKind && <div className="seg" role="group" aria-label={t('aiTitle', lang)}>
          <button aria-pressed={mode === 'monthly'} onClick={() => setMode('monthly')}>{t('modeMonthly', lang)}</button>
          <button aria-pressed={mode === 'range'} onClick={() => setMode('range')}>{t('modeRange', lang)}</button>
        </div>}
      </div>
      {mode === 'range' && rangeKind && (
        <>
          <div className="presets" role="group" aria-label={t('pickPreset', lang)}>
            {sums.range_presets.map(r => <button key={r.id} className="chip" aria-pressed={preset === r.id} onClick={() => setPreset(r.id)}>{lang === 'id' ? r.label_id : r.label_en}</button>)}
            <button className="chip" aria-pressed={preset === 'free'} onClick={() => setPreset('free')}>{t('freeRange', lang)}</button>
          </div>
          {preset === 'free' ? <RangePicker months={months} range={free} onChange={r => { setFree(r); setLive('') }} />
            : p && <div className="muted small">{fmtMonth(p.start, lang)} {t('to', lang)} {fmtMonth(p.end, lang)}</div>}
        </>
      )}
      {!isFree && (pre ? (
        <>{pre.source === 'template' && br ? listBox(factLines(pre.facts, br, lang)) : <p className="ai-text">{decode(lang === 'id' ? pre.id : pre.en)}</p>}
          {chip(pre.source)}{pre.source === 'template' && <p className="note">{t('fbColab', lang)}</p>}{factsBox(pre.facts)}</>
      ) : <p className="muted">{t('noSummary', lang)}</p>)}
      {isFree && (
        <div>
          <div className="toolbar" style={{ marginTop: 10 }}>
            <span className="chip"><Cpu size={13} aria-hidden="true" />{
              st.s === 'checking' ? t('stChecking', lang) : st.s === 'unsupported' ? t('stUnsupported', lang) : st.s === 'error' ? t('stError', lang)
                : st.s === 'loading' ? `${t('stLoading', lang)} ${Math.round(st.progress * 100)}%` : st.s === 'ready' ? `${t('stReady', lang)} (${AI.shortName(st.model)})`
                  : st.cached ? t('stCached', lang) : t('stNotLoaded', lang)}</span>
            {st.s === 'ready-to-prepare' && !st.cached && <button className="btn" onClick={() => AI.prepare()}><DlIcon size={15} aria-hidden="true" />{t('prepare', lang)}</button>}
            {!busy ? <button className="btn gold" onClick={run} disabled={st.s === 'checking' || st.s === 'loading'}><Sparkles size={15} aria-hidden="true" />
              {st.s === 'unsupported' || st.s === 'error' ? t('makeFacts', lang) : t('makeRange', lang)}</button>
              : <button className="btn" onClick={() => abort.current?.abort()}><Square size={14} aria-hidden="true" />{t('cancel', lang)}</button>}
            <button className="iconbtn" onClick={reset} title={t('resetDemo', lang)} aria-label={t('resetDemo', lang)}><RotateCcw size={15} /></button>
          </div>
          {st.s === 'loading' && <div className="progress" role="progressbar" aria-valuenow={Math.round(st.progress * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${st.progress * 100}%` }} /></div>}
          {st.s === 'loading' && <p className="note">{t('loadingNote', lang)}</p>}
          {busy && live && <p className="ai-text" aria-live="polite">{live}<span className="caret" /></p>}
          {!busy && res && <>{res.list ? listBox(res.list) : <p className="ai-text">{res.text}</p>}{chip(res.source, res.model)}{res.note && <p className="note">{res.note}</p>}{factsBox(res.facts)}</>}
          {!busy && !res && <p className="muted small">{t(st.s === 'unsupported' || st.s === 'error' ? 'freeHintFacts' : 'freeHint', lang)}</p>}
        </div>
      )}
      <p className="note">{t('aiNote', lang)}</p>
    </section>
  )
}
