import { useState } from 'react'
import { Sparkles, FileText } from 'lucide-react'
import { useApp } from '../state'
import { t, fmtMonth } from '../i18n'
import type { Summaries } from '../data'

/** AI summary panel: monthly mode (default, shown at once) or a preset range. */
export default function AISummary({ sums, viewKey, rangeKind, rangeSuffix = '' }: { sums: Summaries; viewKey: string; rangeKind?: string; rangeSuffix?: string }) {
  const { lang } = useApp()
  const [mode, setMode] = useState<'monthly' | 'range'>('monthly')
  const [preset, setPreset] = useState(sums.range_presets[0]?.id ?? '')
  const p = sums.range_presets.find(x => x.id === preset)
  const key = mode === 'monthly' || !rangeKind ? viewKey : p ? `range|${rangeKind}|${p.start}|${p.end}${rangeSuffix}` : ''
  const s = sums.summaries[key]
  return (
    <section className="panel" aria-labelledby="ai-h">
      <div className="panel-head">
        <h2 id="ai-h"><Sparkles size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} aria-hidden="true" />{t('aiTitle', lang)}</h2>
        {rangeKind && <div className="seg" role="group" aria-label={t('aiTitle', lang)}>
          <button aria-pressed={mode === 'monthly'} onClick={() => setMode('monthly')}>{t('modeMonthly', lang)}</button>
          <button aria-pressed={mode === 'range'} onClick={() => setMode('range')}>{t('modeRange', lang)}</button>
        </div>}
      </div>
      {mode === 'range' && (
        <>
          <div className="presets" role="group" aria-label={t('pickPreset', lang)}>
            {sums.range_presets.map(r => (
              <button key={r.id} className="chip" aria-pressed={preset === r.id} onClick={() => setPreset(r.id)}>
                {lang === 'id' ? r.label_id : r.label_en}
              </button>
            ))}
          </div>
          {p && <div className="muted small">{fmtMonth(p.start, lang)} {t('to', lang)} {fmtMonth(p.end, lang)}</div>}
        </>
      )}
      {s ? (
        <>
          <p className="ai-text">{lang === 'id' ? s.id : s.en}</p>
          <div className="chip" title={sums.model}>
            {s.source === 'llm' ? <Sparkles size={13} aria-hidden="true" /> : <FileText size={13} aria-hidden="true" />}
            {t(s.source === 'llm' ? 'sourceLlm' : 'sourceTemplate', lang)}
          </div>
          <details className="facts">
            <summary>{t('factsUsed', lang)} ({s.facts.length})</summary>
            <ul>{s.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
          </details>
        </>
      ) : <p className="muted">{t('noSummary', lang)}</p>}
      <p className="note">{t('aiNote', lang)}{mode === 'range' ? ' ' + t('customRangeSoon', lang) : ''}</p>
    </section>
  )
}
