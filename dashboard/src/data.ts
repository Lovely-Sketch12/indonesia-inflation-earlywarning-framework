import { useEffect, useState } from 'react'

export type Level = 'Low' | 'Medium' | 'High'
export interface Meta {
  title: string; generated: string; as_of: string; news_end: string; last_released_month: string
  validation_start: string; test_start: string; materiality_pp: number
  spike_threshold: { p90: number; p10: number; months: number; window: string }
  driver_categories: string[]; news_topics: string[]
}
export interface Forecast {
  date: string; target: 'm1' | 'm3'; model_key: 'locked' | 'combination'; period: string; target_month: string
  pred: number; pi_low: number; pi_high: number; p_Low: number; p_Medium: number; p_High: number; warning: Level
  actual: number | null; actual_level: Level | null; fixed_origin: boolean; dominant: string | null; topic: string | null; rule: string | null
}
export interface Inflation { month: string; mtm: number | null; yoy: number | null; release: string | null; level: Level; thr_medium: number; thr_high: number }
export interface DriverMonth {
  target: 'm1' | 'm3'; target_month: string; period: 'training' | 'validation' | 'test'; base: number
  persistence: number; seasonal: number; exchange_rate: number; monetary: number; oil: number; news: number
  dominant: string; dominant_down: string; topic: string | null; rule: string | null; rule_type: 'warning' | 'retrospective' | null
  warning: Level | null; actual: number | null; actual_level: Level | null; forecast_mean: number | null; insample_mean: number | null
}
export interface RuleLayer { id: string; text_id: string; text_en: string; label_id?: string; label_en?: string; refs?: string[] }
export interface Rules {
  version: string; materiality_pp: number; references: string[]
  intensity: Record<string, RuleLayer>; areas: Record<string, RuleLayer>; topics: Record<string, RuleLayer>
}
export interface Summary { id: string; en: string; source: 'llm' | 'template' | 'narrative'; facts: string[] }
export interface Summaries {
  model: string; generated: string; as_of: string
  range_presets: { id: string; start: string; end: string; label_id: string; label_en: string }[]
  browser?: { system: string; task: Record<string, string>; materiality_pp: number; fc_start: string; cat_en: Record<string, string>
    grp: Record<string, string>; lbl_id: Record<string, string>; id_repl: [string, string][] }
  summaries: Record<string, Summary>
}

const BASE = import.meta.env.BASE_URL + 'data/'
const cache = new Map<string, Promise<unknown>>()
export function load<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(BASE + path).then(r => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`)
      return r.json()
    }))
  }
  return cache.get(path) as Promise<T>
}

/** Load several bundle files; returns undefined until all are ready. */
export function useData<T extends unknown[]>(...paths: string[]): { data?: T; error?: string } {
  const [state, setState] = useState<{ data?: T; error?: string }>({})
  const key = paths.join('|')
  useEffect(() => {
    let alive = true
    Promise.all(paths.map(p => load(p)))
      .then(d => { if (alive) setState({ data: d as T }) })
      .catch(e => { if (alive) setState({ error: String(e) }) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

export const monthKey = (iso: string) => iso.slice(0, 7)
export const monthsBetween = (a: string, b: string): string[] => {
  const out: string[] = []
  let [y, m] = a.split('-').map(Number)
  const [ye, me] = b.split('-').map(Number)
  while (y < ye || (y === ye && m <= me)) {
    out.push(`${y}-${String(m).padStart(2, '0')}`)
    m += 1; if (m > 12) { m = 1; y += 1 }
  }
  return out
}

export function ruleParts(rules: Rules, rid: string | null | undefined) {
  if (!rid) return null
  const p = rid.split('-')
  const find = (o: Record<string, RuleLayer>, id: string) => Object.values(o).find(v => v.id === id)
  return { intensity: find(rules.intensity, p[0]), area: find(rules.areas, p[1]), topic: p[2] ? find(rules.topics, p[2]) : undefined }
}

/** Headlines from GDELT can carry HTML entities (e.g. &#x2014;); show them as characters, never as HTML. */
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
export const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m)
