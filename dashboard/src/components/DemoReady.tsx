import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Loader2, Trash2, RefreshCw } from 'lucide-react'
import { useApp } from '../state'
import { t } from '../i18n'
import * as AI from '../ai/engine'
import { demoChecks } from './Pwa'

type S = 'wait' | 'ok' | 'no'
/** "Demo readiness" panel: the three things to see green before a live demo. */
export default function DemoReady() {
  const { lang } = useApp()
  const [data, setData] = useState<S>('wait')
  const [st, setSt] = useState<AI.Status>({ s: 'checking' })
  const gpu: S = st.s === 'checking' ? 'wait' : st.s === 'unsupported' ? 'no' : 'ok'
  const model: S = st.s === 'checking' || st.s === 'loading' ? 'wait' : st.s === 'ready' || (st.s === 'ready-to-prepare' && st.cached) ? 'ok' : 'no'
  const run = async () => {
    setData('wait')
    const d = await demoChecks(); setData(d.data ? 'ok' : 'no')
    await AI.check()
  }
  useEffect(() => AI.subscribe(setSt), [])
  useEffect(() => { demoChecks().then(d => setData(d.data ? 'ok' : 'no')); AI.check() }, [])
  const Icon = ({ s }: { s: S }) => (s === 'ok' ? <CheckCircle2 size={18} color="var(--low)" aria-label="OK" /> : s === 'no' ? <XCircle size={18} color="var(--high)" aria-label="X" /> : <Loader2 size={18} className="spin" aria-label="…" />)
  const rows: [S, string, string][] = [
    [data, t('drData', lang), t(data === 'no' ? 'drDataNo' : 'drDataOk', lang)],
    [gpu, t('drGpu', lang), t(gpu === 'no' ? 'drGpuNo' : 'drGpuOk', lang)],
    [model, t('drModel', lang), t(model === 'no' ? 'drModelNo' : 'drModelOk', lang)],
  ]
  return (
    <section className="panel prose" aria-labelledby="dr-h">
      <h3 id="dr-h" style={{ marginTop: 0 }}>{t('drTitle', lang)}</h3>
      <ul className="checklist">{rows.map(([s, h, d]) => <li key={h}><Icon s={s} /><div><b>{h}</b><div className="muted small">{d}</div></div></li>)}</ul>
      <div className="toolbar" style={{ marginTop: 10 }}>
        <button className="btn" onClick={run}><RefreshCw size={15} aria-hidden="true" />{t('drRecheck', lang)}</button>
        {(st.s === 'ready' || (st.s === 'ready-to-prepare' && st.cached)) && <button className="btn" onClick={() => AI.forget()}><Trash2 size={15} aria-hidden="true" />{t('drForget', lang)}</button>}
      </div>
    </section>
  )
}
