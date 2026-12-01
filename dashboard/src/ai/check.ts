// Number check and bilingual fact summary: ports of Step 14 numbers_ok() and template(), with the same rules
// (exported by Step 14 in summaries.json "browser").
import type { Summaries } from '../data'
type Br = NonNullable<Summaries['browser']>

const NUM = /\d{1,3}(?:[.,]\d{3})+(?![.,]?\d)|\d+(?:[.,]\d+)?/g
function values(tok: string): [number, number][] {
  const out: [number, number][] = []
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(tok)) out.push([Number(tok.replace(/[.,]/g, '')), 0])
  const t = tok.replace(',', '.')
  if ((t.match(/\./g) ?? []).length <= 1) out.push([Number(t), t.includes('.') ? t.split('.')[1].length : 0])
  return out
}
/** Every number in the text must be in the facts (exact, rounded, or without its sign); integers up to 12 are free. */
export function numbersOk(text: string, facts: string[]): { ok: boolean; bad: string[] } {
  const fv = (facts.join(' ').match(NUM) ?? []).flatMap(tok => values(tok).map(v => v[0]))
  const bad = (text.match(NUM) ?? []).filter(tok => !values(tok).some(([v, d]) => (d === 0 && v <= 12) || fv.some(f => Math.abs(v - f) <= 0.5 * 10 ** -d + 1e-9)))
  return { ok: bad.length === 0, bad }
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function toId(line: string, br: Br): string {
  for (const [a, b] of br.id_repl) line = line.replace(new RegExp(a, a.startsWith('^') ? '' : 'g'), b)
  for (const [en, idn] of Object.entries(br.lbl_id).sort((x, y) => y[0].length - x[0].length))
    line = line.replace(new RegExp(`(?<![\\w/])${esc(en)}(?![\\w/])`, 'g'), idn)
  line = line.replace(/(\d),(\d{3})(?!\d)/g, '$1 $2').replace(/(\d)\.(\d)/g, '$1,$2').replace(/ /g, '.')
  return line.replace(/ {2}/g, ' ').trim()
}
export function template(facts: string[], br: Br, lang: 'id' | 'en'): string {
  const keep = facts.filter(l => !l.startsWith('limitation') && !l.startsWith('wording'))
  const rx = (L: string) => new RegExp(`^(outlook m\\d |m\\d )?rule( \\(retrospective, from the actual level\\))? \\(${L}\\)`)
  if (lang === 'en') {
    const en = keep.filter(l => !l.includes('(ID)'))
    const rules = en.filter(l => rx('EN').test(l)).map(l => l.split(': ').slice(1).join(': '))
    return 'Fact summary: ' + en.filter(l => !rx('EN').test(l)).map(l => l.replace(' (EN)', '')).join('; ') + '.' + (rules.length ? ' Recommendation: ' + rules.join(' ') : '')
  }
  const idn = keep.filter(l => !l.includes('(EN)'))
  const rules = idn.filter(l => rx('ID').test(l)).map(l => l.split(': ').slice(1).join(': '))
  return 'Ringkasan fakta: ' + idn.filter(l => !rx('ID').test(l)).map(l => toId(l.replace(' (ID)', ''), br)).join('; ') + '.' + (rules.length ? ' Rekomendasi: ' + rules.join(' ') : '')
}

/** The same fact summary as a list (one fact per line), for reading on screen. */
export function factLines(facts: string[], br: Br, lang: 'id' | 'en'): string[] {
  const keep = facts.filter(l => !l.startsWith('limitation') && !l.startsWith('wording') && !l.includes(lang === 'id' ? '(EN)' : '(ID)'))
  const L = lang === 'id' ? 'ID' : 'EN'
  const rx = new RegExp(`^(outlook m\\d |m\\d )?rule( \\(retrospective, from the actual level\\))? \\(${L}\\)`)
  return keep.map(l => {
    if (rx.test(l)) return (lang === 'id' ? 'Rekomendasi: ' : 'Recommendation: ') + l.split(': ').slice(1).join(': ')
    const x = l.replace(` (${L})`, '')
    return lang === 'id' ? toId(x, br) : x
  }).map(x => x.charAt(0).toUpperCase() + x.slice(1))
}
