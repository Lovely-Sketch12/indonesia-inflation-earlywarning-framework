import { useEffect, useMemo, useState } from 'react'
import { Download as DlIcon, X } from 'lucide-react'
import { useApp } from '../state'
import { t } from '../i18n'
import { load, monthsBetween } from '../data'
import { RangePicker } from './ui'

type Row = Record<string, unknown>
interface Spec { id: string; id_l: string; en_l: string; file: string; pick: (j: unknown) => Row[]; month: (r: Row) => string; pivot?: string; monthly: boolean }

const m7 = (v: unknown) => String(v ?? '').slice(0, 7)
const SPECS: Spec[] = [
  { id: 'inflation', id_l: 'Inflasi bulanan + ambang', en_l: 'Monthly inflation + thresholds', file: 'inflation.json', pick: j => j as Row[], month: r => m7(r.month), monthly: true },
  { id: 'forecasts_first', id_l: 'Proyeksi pertama tiap bulan (model terkunci)', en_l: 'First forecast per month (locked model)', file: 'forecasts.json',
    pick: j => (j as Row[]).filter(r => r.model_key === 'locked' && r.fixed_origin), month: r => m7(r.target_month), pivot: 'target', monthly: true },
  { id: 'forecasts', id_l: 'Proyeksi harian (semua model)', en_l: 'Daily forecasts (all models)', file: 'forecasts.json', pick: j => j as Row[], month: r => m7(r.target_month), monthly: false },
  { id: 'drivers_monthly', id_l: 'Penggerak per bulan target', en_l: 'Drivers per target month', file: 'drivers_monthly.json', pick: j => j as Row[], month: r => m7(r.target_month), pivot: 'target', monthly: true },
  { id: 'drivers_daily', id_l: 'Penggerak harian', en_l: 'Daily drivers', file: 'drivers_daily.json', pick: j => j as Row[], month: r => m7(r.date), monthly: false },
  { id: 'macro_monthly', id_l: 'Makro bulanan (BI Rate, M2)', en_l: 'Monthly macro (BI Rate, M2)', file: 'macro.json', pick: j => (j as { monthly: Row[] }).monthly, month: r => m7(r.month), monthly: true },
  { id: 'macro_daily', id_l: 'Makro harian (USD/IDR, Brent)', en_l: 'Daily macro (USD/IDR, Brent)', file: 'macro.json', pick: j => (j as { daily: Row[] }).daily, month: r => m7(r.date), monthly: false },
  { id: 'news_monthly', id_l: 'Berita bulanan per kelompok', en_l: 'Monthly news by group', file: 'news_monthly.json', pick: j => j as Row[], month: r => m7(r.month), pivot: 'group', monthly: true },
  { id: 'headlines', id_l: 'Judul berita (sampel bulanan)', en_l: 'Headlines (monthly sample)', file: 'headlines.json',
    pick: j => (j as { monthly: Row[] }).monthly.map(r => ({ ...r, topics: (r.topics as string[]).join(';') })), month: r => m7(r.dt), monthly: false },
]

const csv = (rows: Row[], cols: string[]) => {
  const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
}
const save = (name: string, text: string) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }))
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export default function Download({ onClose, lastMonth }: { onClose: () => void; lastMonth: string }) {
  const { lang } = useApp()
  const months = useMemo(() => monthsBetween('2015-01', lastMonth), [lastMonth])
  const [range, setRange] = useState<[string, string]>([months[0], months[months.length - 1]])
  const [files, setFiles] = useState<string[]>(['inflation', 'forecasts_first'])
  const [focus, setFocus] = useState('inflation')
  const [cols, setCols] = useState<Record<string, string[]>>({})
  const [rows, setRows] = useState<Record<string, Row[]>>({})
  const [merge, setMerge] = useState(false)

  useEffect(() => {                                       // load the chosen tables (cached)
    files.forEach(id => {
      if (rows[id]) return
      const s = SPECS.find(x => x.id === id)!
      load(s.file).then(j => {
        const r = s.pick(j)
        setRows(o => ({ ...o, [id]: r }))
        setCols(o => (o[id] ? o : { ...o, [id]: Object.keys(r[0] ?? {}) }))
      })
    })
  }, [files, rows])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])

  const inRange = (s: Spec) => (rows[s.id] ?? []).filter(r => { const m = s.month(r); return m >= range[0] && m <= range[1] })
  const go = () => {
    const chosen = SPECS.filter(s => files.includes(s.id) && rows[s.id])
    const tag = `${range[0]}_${range[1]}`
    if (merge) {
      const monthly = chosen.filter(s => s.monthly)
      const out = new Map<string, Row>(months.filter(m => m >= range[0] && m <= range[1]).map(m => [m, { month: m }]))
      const head = ['month']
      monthly.forEach(s => {
        const keep = (cols[s.id] ?? []).filter(c => !['month', 'target_month', s.pivot ?? ''].includes(c))
        inRange(s).forEach(r => {
          const sfx = s.pivot ? `_${r[s.pivot]}` : ''
          const o = out.get(s.month(r)); if (!o) return
          keep.forEach(c => { const n = `${s.id}.${c}${sfx}`; o[n] = r[c]; if (!head.includes(n)) head.push(n) })
        })
      })
      save(`ews_merged_monthly_${tag}.csv`, csv([...out.values()], head))
      chosen.filter(s => !s.monthly).forEach(s => save(`ews_${s.id}_${tag}.csv`, csv(inRange(s), cols[s.id] ?? [])))
    } else {
      chosen.forEach(s => save(`ews_${s.id}_${tag}.csv`, csv(inRange(s), cols[s.id] ?? [])))
    }
  }
  const fs = SPECS.find(s => s.id === focus) ?? SPECS[0]
  const all = Object.keys(rows[focus]?.[0] ?? {})
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="dl-h" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="panel-head"><h2 id="dl-h">{t('dlTitle', lang)}</h2><button className="iconbtn" onClick={onClose} aria-label={t('dlClose', lang)}><X size={18} /></button></div>
        <div className="cols">
          <div>
            <h3>{t('dlFiles', lang)}</h3>
            <div className="checks">{SPECS.map(s => (
              <label key={s.id}>
                <input type="checkbox" checked={files.includes(s.id)} onChange={e => { setFiles(e.target.checked ? [...files, s.id] : files.filter(x => x !== s.id)); if (e.target.checked) setFocus(s.id) }} />
                <span>{lang === 'id' ? s.id_l : s.en_l}</span>
              </label>))}
            </div>
          </div>
          <div style={{ minWidth: 0 }}>
            <h3>{t('dlRows', lang)}</h3>
            <RangePicker months={months} range={range} onChange={setRange} />
            <div className="toolbar" style={{ marginTop: 14 }}>
              <h3>{t('dlColumns', lang)}</h3>
              <select aria-label={t('dlFiles', lang)} value={focus} onChange={e => setFocus(e.target.value)}>
                {SPECS.filter(s => files.includes(s.id)).map(s => <option key={s.id} value={s.id}>{lang === 'id' ? s.id_l : s.en_l}</option>)}
              </select>
            </div>
            {files.includes(focus) && rows[focus] ? (
              <>
                <div className="toolbar" style={{ margin: '4px 0 6px' }}>
                  <button className="chip" onClick={() => setCols({ ...cols, [focus]: all })}>{t('dlAll', lang)}</button>
                  <button className="chip" onClick={() => setCols({ ...cols, [focus]: [] })}>{t('dlNone', lang)}</button>
                  <span className="muted small">{inRange(fs).length.toLocaleString()} {t('dlRowsInfo', lang)}</span>
                </div>
                <div className="colchecks">{all.map(c => (
                  <label key={c} className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" checked={(cols[focus] ?? []).includes(c)} onChange={e => setCols({ ...cols, [focus]: e.target.checked ? [...(cols[focus] ?? []), c] : (cols[focus] ?? []).filter(x => x !== c) })} />{c}
                  </label>))}
                </div>
              </>
            ) : <p className="muted small">{t('loading', lang)}</p>}
            <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
              <input type="checkbox" checked={merge} onChange={e => setMerge(e.target.checked)} />{t('dlMerge', lang)}
            </label>
            <div className="toolbar" style={{ marginTop: 14, justifyContent: 'space-between' }}>
              <span className="note" style={{ margin: 0 }}>{t('dlLicence', lang)}</span>
              <button className="btn gold" onClick={go} disabled={!files.length}><DlIcon size={16} aria-hidden="true" />{t('dlGo', lang)}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
