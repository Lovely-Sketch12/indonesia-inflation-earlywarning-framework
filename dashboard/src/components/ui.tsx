import { useMemo, useState, type ReactNode } from 'react'
import { useApp } from '../state'
import { t, type Lang } from '../i18n'
import { MonthPicker } from './Shell'
import type { Rules } from '../data'

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(o => <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.l}</button>)}
    </div>
  )
}

/** "From month X to month Y" slicer. */
export function RangePicker({ months, range, onChange }: { months: string[]; range: [string, string]; onChange: (r: [string, string]) => void }) {
  const { lang } = useApp()
  return (
    <div className="range">
      <span className="muted small">{t('from', lang)}</span>
      <MonthPicker value={range[0]} months={months.filter(m => m <= range[1])} onChange={m => onChange([m, range[1]])} label={t('from', lang)} />
      <span className="muted small">{t('to', lang)}</span>
      <MonthPicker value={range[1]} months={months.filter(m => m >= range[0])} onChange={m => onChange([range[0], m])} label={t('to', lang)} />
    </div>
  )
}
export function useRange(months: string[], start?: string): [[string, string], (r: [string, string]) => void] {
  const init = useMemo<[string, string]>(() => [start && months.includes(start) ? start : months[0], months[months.length - 1]], [months, start])
  const [r, setR] = useState<[string, string] | null>(null)
  const cur = r && months.includes(r[0]) && months.includes(r[1]) ? r : init
  return [cur, setR]
}

export function Panel({ title, right, children, note, id }: { title: string; right?: ReactNode; children: ReactNode; note?: string; id?: string }) {
  return (
    <section className="panel" aria-label={title} id={id}>
      <div className="panel-head"><h2>{title}</h2>{right}</div>
      {children}
      {note && <p className="note">{note}</p>}
    </section>
  )
}

export function Table({ cols, rows, caption }: { cols: { k: string; l: string; f?: (v: unknown, r: Record<string, unknown>) => ReactNode; num?: boolean }[]; rows: Record<string, unknown>[]; caption?: string }) {
  return (
    <div className="tablewrap">
      <table>
        {caption && <caption>{caption}</caption>}
        <thead><tr>{cols.map(c => <th key={c.k} className={c.num ? 'num' : ''} scope="col">{c.l}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{cols.map(c => <td key={c.k} className={c.num ? 'num' : ''}>{c.f ? c.f(r[c.k], r) : String(r[c.k] ?? '–')}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export const num = (v: unknown, lang: Lang, d = 3) =>
  typeof v === 'number' && !Number.isNaN(v) ? v.toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–'
export const pct0 = (v: unknown, lang: Lang) =>
  typeof v === 'number' && !Number.isNaN(v) ? `${Math.round(v * 100).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB')}%` : '–'

export const GROUP_LABEL: Record<string, { id: string; en: string }> = {
  all: { id: 'Semua', en: 'All' }, global: { id: 'Global', en: 'Global' }, national: { id: 'Nasional', en: 'National' }, id_related: { id: 'Terkait Indonesia', en: 'Indonesia-related' },
}
export const topicLabel = (rules: Rules, k: string, lang: Lang) => {
  const v = rules.topics[k]
  return v ? (lang === 'id' ? v.label_id! : v.label_en!) : k
}
