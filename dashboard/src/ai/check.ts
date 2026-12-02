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

// Content checks (port of Step 14 content_check), for one language at a time.
const EN_W = new Set('the and of with by in on to for as amid after over driven upward downward review which was were appears apparently from this that these is are has have due while its forecast forecasts outlook driver drivers error'.split(' '))
const ID_W = new Set('dan yang dengan tampaknya untuk pada dari ini adalah karena sebesar menjadi tersebut juga'.split(' '))
const MONTHS: Record<string, number> = {}
'januari februari maret april mei juni juli agustus september oktober november desember'.split(' ').forEach((m, i) => (MONTHS[m] = i + 1))
'january february march april may june july august september october november december'.split(' ').forEach((m, i) => (MONTHS[m] = i + 1))
'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').forEach((m, i) => (MONTHS[m] = i + 1))
Object.assign(MONTHS, { agu: 8, ags: 8, okt: 10, des: 12 })
const FLIPS: [RegExp, string][] = [
  [/\b(menang|kemenangan|memenangkan|victory|victories|won|wins|win|winning)\b/i, 'won'], [/\b(kalah|kekalahan|defeat|defeated|defeats|lost|loses|loss)\b/i, 'lost'],
  [/\b(setuju|menyetujui|disetujui|persetujuan|approve|approves|approved|approval)\b/i, 'approved'], [/\b(tolak|menolak|ditolak|penolakan|reject|rejects|rejected|rejection)\b/i, 'rejected']]
const pad = (n: number) => String(n).padStart(2, '0')
function monthsIn(t: string): Set<string> {
  const out = new Set<string>()
  for (const m of t.matchAll(/\b(\d{1,2})\/(\d{4})\b/g)) { const a = Number(m[1]); if (a >= 1 && a <= 12) out.add(`${pad(a)}/${m[2]}`) }
  for (const m of t.matchAll(/\b([A-Za-z]{3,9}) (\d{4})\b/g)) { const k = MONTHS[m[1].toLowerCase()]; if (k) out.add(`${pad(k)}/${m[2]}`) }
  return out
}
/** null if the text passes; otherwise the reason. */
export function contentCheck(text: string, lang: 'id' | 'en', facts: string[]): string | null {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? []
  if (lang === 'id' && words.filter(w => EN_W.has(w)).length >= 3) return 'language'
  if (lang === 'en' && words.filter(w => ID_W.has(w)).length >= 3) return 'language'
  const j = facts.join(' ')
  const pos = text.replace(/\b(bukan|tidak|non|not)[\s-]+retrospe\w*/gi, '')      // "not retrospective" is fine
  if (/retrospe/i.test(pos) && !/(?<!not )retrospective/.test(j)) return 'retrospective'
  if (facts.some(l => l.startsWith('wording: no actual')) && /\b(tampaknya|didorong|dipicu|appears?|apparently|driven|triggered)\b/i.test(text)) return 'cause words'
  for (const [rx, lab] of FLIPS) if (rx.test(text) && !rx.test(j)) return `meaning: ${lab}`
  const have = monthsIn(j), miss = [...monthsIn(text)].filter(m => !have.has(m))
  if (miss.length && have.size) return `month: ${miss.slice(0, 3).join(', ')}`
  const years = new Set([...j.matchAll(/(?:^|\s)year (\d{4}):/g)].map(m => m[1]))            // range stories: name at least 75% of the years
  if (years.size >= 3) {
    const said = new Set(text.match(/\b20\d{2}\b/g) ?? [])
    const n = [...years].filter(y => said.has(y)).length
    if (n < 0.75 * years.size) return `coverage: ${n} of ${years.size} years named`
  }
  return null
}
