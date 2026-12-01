import { useApp } from '../state'
import { t, type Key } from '../i18n'
import { ruleParts, type Rules } from '../data'

/** The three rule layers behind a recommendation, with references. */
export default function Recommendation({ rules, rid, retrospective, sub }: { rules: Rules; rid: string | null | undefined; retrospective: boolean; sub?: string }) {
  const { lang } = useApp()
  const r = ruleParts(rules, rid)
  const fix = (x?: string) => (x ?? '').replace('driver dominan', 'penggerak dominan')      // same term as the AI glossary
  const txt = (o?: { text_id: string; text_en: string }) => fix(o ? (lang === 'id' ? o.text_id : o.text_en) : '')
  const lab = (o?: { label_id?: string; label_en?: string }) => fix(o ? (lang === 'id' ? o.label_id : o.label_en) : '')
  const refs = [...(r?.area?.refs ?? []), ...(r?.topic?.refs ?? [])]
  const layers: { k: Key; head?: string; body: string }[] = r ? [
    { k: 'layerIntensity', body: txt(r.intensity) },
    { k: 'layerArea', head: lab(r.area), body: txt(r.area) },
    ...(r.topic ? [{ k: 'layerTopic' as Key, head: lab(r.topic), body: txt(r.topic) }] : []),
  ] : []
  return (
    <section className="panel" aria-labelledby="rec-h">
      <div className="panel-head">
        <h2 id="rec-h">{t('recTitle', lang)}</h2>
        {rid && <span className="chip" title="Rule ID">{rid}</span>}
      </div>
      <p className="muted small" style={{ margin: 0 }}>{retrospective ? t('recRetro', lang) : (sub ?? t('recFor', lang))}</p>
      {r ? (
        <ol className="layers" style={{ listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
          {layers.map((l, i) => (
            <li className="layer" key={l.k}>
              <span className="n" aria-hidden="true">{i + 1}</span>
              <div><h3>{t(l.k, lang)}{l.head ? `: ${l.head}` : ''}</h3><p>{l.body}</p></div>
            </li>
          ))}
        </ol>
      ) : <p className="muted">{t('noRule', lang)}</p>}
      {refs.length > 0 && (
        <details className="refs">
          <summary>{t('references', lang)} ({refs.length})</summary>
          <ul>{refs.map(x => <li key={x}>{x}</li>)}</ul>
        </details>
      )}
    </section>
  )
}
