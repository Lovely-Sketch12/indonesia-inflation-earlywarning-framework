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
// Narrative fact phrases (Step 14, 03/12/2026); also in summaries.json once Step 14 has run again, kept here so older bundles translate them too.
const NARR_REPL: [string, string][] = [['model explanation of (\\S+)', 'penjelasan model $1'], ['model value for (\\S+)', 'nilai model untuk $1'],
  ['\\+ drivers (\\S+) pp = model value', '+ penggerak $1 pp = nilai model'], ['\\+ drivers (\\S+) pp =', '+ penggerak $1 pp ='], ['outside the model', 'di luar model'],
  ['\\bmodel value\\b', 'nilai model'], ['^previous month (\\S+):', 'bulan sebelumnya $1:'], ['change from (\\S+) to (\\S+):', 'perubahan dari $1 ke $2:'],
  ['^next month (\\S+) \\(known later, released ([^)]+)\\):', 'bulan berikutnya $1 (diketahui kemudian, rilis $2):'], ['change from (\\S+):', 'perubahan dari $1:'],
  ['; next (\\S+):', '; bulan berikutnya $1:'], ['\\(rose', '(naik'], ['\\(fell', '(turun'], ['\\(unchanged', '(tetap'], ['\\brose\\b', 'naik'], ['\\bfell\\b', 'turun'],
  ['^rule (\\S+) in ', 'aturan $1 pada '], [' and others \\(', ' dan lainnya (']]
export function toId(line: string, br: Br): string {
  for (const [a, b] of NARR_REPL) line = line.replace(new RegExp(a, a.startsWith('^') ? '' : 'g'), b)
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

/** English news sentence in the range facts -> its Indonesian version (both from the Step 14 news summaries). */
export type NewsId = Map<string, string>
function idLine(l: string, br: Br, newsId?: NewsId): string {
  if (newsId) for (const [en, idn] of newsId) if (l.includes('news: ' + en)) return toId(l.replace('news: ' + en, 'BERITA_ID'), br).replace('BERITA_ID', 'berita: ' + idn)
  return toId(l, br)
}
/** The facts the in-browser model sees: one language only (Indonesian facts for an Indonesian summary). */
export function modelFacts(facts: string[], br: Br, lang: 'id' | 'en', newsId?: NewsId): string[] {
  const keep = facts.filter(l => !l.includes(lang === 'id' ? '(EN)' : '(ID)'))
  return lang === 'en' ? keep : keep.map(l => (l.includes('(ID)') ? l : idLine(l, br, newsId)))
}
/** The same fact summary as a list (one fact per line), for reading on screen. */
export function factLines(facts: string[], br: Br, lang: 'id' | 'en', newsId?: NewsId): string[] {
  const keep = facts.filter(l => !l.startsWith('limitation') && !l.startsWith('wording') && !l.includes(lang === 'id' ? '(EN)' : '(ID)'))
  const L = lang === 'id' ? 'ID' : 'EN'
  const rx = new RegExp(`^(outlook m\\d |m\\d )?rule( \\(retrospective, from the actual level\\))? \\(${L}\\)`)
  return keep.map(l => {
    if (rx.test(l)) return (lang === 'id' ? 'Rekomendasi: ' : 'Recommendation: ') + l.split(': ').slice(1).join(': ')
    const x = l.replace(` (${L})`, '')
    return lang === 'id' ? idLine(x, br, newsId) : x
  }).map(x => x.charAt(0).toUpperCase() + x.slice(1))
}

// Content checks (port of Step 14 content_check), for one language at a time.
const EN_W = new Set('the and of with by in on to for as amid after over driven upward downward review which was were appears apparently from this that these is are has have due while its forecast forecasts outlook driver drivers error'.split(' '))
// English words of the fact lines themselves: a 3B model that copies the facts instead of writing Indonesian is caught here
const EN_FACT = new Set('topic topics year years mean day articles outlet outlets distinctive words group related frequent leading largest monthly rise previous months spike dip notable rule news value outside change level actual'.split(' '))
const grams = (t: string) => { const w = t.toLowerCase().match(/[a-z]+|\d+(?:[.,]\d+)?/g) ?? []; return w.slice(0, Math.max(0, w.length - 3)).map((_, i) => w.slice(i, i + 4).join(' ')) }
/** Share of the text's 4-word sequences found word for word in the facts (Step 14 texts: median 0.06, 95th percentile 0.29). */
export function copied(text: string, facts: string[]): number {
  const f = new Set(grams(facts.join(' '))), g = grams(text)
  return g.length ? g.filter(x => f.has(x)).length / g.length : 0
}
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
  if (lang === 'id' && words.filter(w => EN_W.has(w) || EN_FACT.has(w)).length >= 3) return 'language'
  if (lang === 'en' && words.filter(w => ID_W.has(w)).length >= 3) return 'language'
  const j = facts.join(' ')
  const pos = text.replace(/\b(bukan|tidak|non|not)[\s-]+retrospe\w*/gi, '')      // "not retrospective" is fine
  if (/retrospe/i.test(pos) && !/(?<!not )retrospective/.test(j)) return 'retrospective'
  if (facts.some(l => l.startsWith('wording: no actual')) && /\b(tampaknya|dipicu|appears?|apparently|triggered)\b/i.test(text)) return 'cause words'
  for (const [rx, lab] of FLIPS) if (rx.test(text) && !rx.test(j)) return `meaning: ${lab}`
  const have = monthsIn(j), miss = [...monthsIn(text)].filter(m => !have.has(m))
  if (miss.length && have.size) return `month: ${miss.slice(0, 3).join(', ')}`
  const years = new Set([...j.matchAll(/(?:^|\s)year (\d{4}): mean/g)].map(m => m[1]))            // range stories: name at least 75% of the years
  if (years.size >= 3) {
    const said = new Set(text.match(/\b20\d{2}\b/g) ?? [])
    const n = [...years].filter(y => said.has(y)).length
    if (n < 0.75 * years.size) return `coverage: ${n} of ${years.size} years named`
  }
  return narrativeCheck(text, facts)
}

// Narrative checks (port of Step 14 narrative_check, range part): drivers called up or down as in the facts, rules only for their months.
const LAB_TXT: Record<string, string> = { persistence: 'persistensi(?: inflasi)?|(?:inflation )?persistence', seasonal: 'musiman|kalender|seasonal|calendar',
  exchange_rate: 'nilai tukar|kurs|exchange rate', monetary: 'moneter|monetary', oil: 'minyak|oil', news: 'berita|news' }
const LAB_FACT: Record<string, string> = { 'inflation persistence': 'persistence', 'seasonal / calendar': 'seasonal', 'exchange rate': 'exchange_rate',
  'monetary (M2, BI Rate)': 'monetary', oil: 'oil', news: 'news' }
const UP_W = /pendorong naik|mendorong naik|dorongan naik|upward|push(?:ed|es|ing)? up|pushing up/g
const DN_W = /penekan turun|penekan|menekan turun|menahan|ditahan|downward|held down|hold(?:s|ing)? down|pull(?:ed|s|ing)? down|push(?:ed|es|ing)? down/g
const INTENS: Record<string, RegExp> = { L: /pemantauan rutin|routine monitoring/i, M: /pemantauan diperketat|closer monitoring/i, H: /respons kebijakan segera|immediate policy response/i }
const MRX = /\b(\d\d)\/(\d{4})\b/g
const MNAME = /\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|january|february|march|may|june|july|august|october|december)\b(?:\s+(20\d\d))?/gi
function factDirs(facts: string[]): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {}
  let cur: string | null = null
  for (const l of facts) for (const part of l.split(';')) {
    const p = part.trimStart(), ms = [...part.matchAll(MRX)]
    if (ms.length && /^(notable|next|drivers of|month:|range:)/.test(p)) cur = `${ms[0][1]}/${ms[0][2]}`
    if (!/^(drivers|next|downward)/.test(p) || !cur) continue
    for (const [sg, rx] of [[1, /upward (.*?)(?:, downward|$)/], [-1, /downward (.*)$/]] as [number, RegExp][]) {
      const g = part.match(rx)
      if (g) for (const [lab, k] of Object.entries(LAB_FACT)) if (new RegExp(`(?<![\\w/])${esc(lab)}(?![\\w/])`).test(g[1])) (out[cur] ??= {})[k] = sg
    }
  }
  return out
}
function factRules(facts: string[]): Record<string, Set<string>> {
  const out: Record<string, Set<string>> = {}
  for (const l of facts) {
    const g = l.match(/^rule ([LMH])-\S+ in (.+?) \((?:EN|ID)\)/)
    if (g) for (const m of g[2].matchAll(MRX)) (out[`${m[1]}/${m[2]}`] ??= new Set()).add(g[1])
    if (l.startsWith('notable')) {
      let cur = ''
      for (const part of l.split(';')) {
        if (part.trimStart().startsWith('notable')) { const m = [...part.matchAll(MRX)][0]; cur = `${m[1]}/${m[2]}` }
        const r = part.match(/^\s*rule ([LMH])-/)
        if (r && cur) (out[cur] ??= new Set()).add(r[1])
      }
    }
  }
  return out
}
function textMonths(sent: string, year: string | null): [string[], string | null] {
  const got = [...sent.matchAll(/\b(\d{1,2})\/(\d{4})\b/g)].filter(m => Number(m[1]) >= 1 && Number(m[1]) <= 12).map(m => `${pad(Number(m[1]))}/${m[2]}`)
  const ys = sent.match(/\b20\d\d\b/g) ?? []
  for (const m of sent.matchAll(MNAME)) {
    if (m[1].toLowerCase() === 'may' && !m[2]) continue
    const y = m[2] ?? (ys.length ? ys[ys.length - 1] : year)
    if (y) got.push(`${pad(MONTHS[m[1].toLowerCase()])}/${y}`)
  }
  return [got, ys.length ? ys[ys.length - 1] : year]
}
export function narrativeCheck(text: string, facts: string[]): string | null {
  const dirs = factDirs(facts), rules = factRules(facts)
  const first = [...facts.join('\n').matchAll(MRX)][0]
  let cur: string | null = first ? `${first[1]}/${first[2]}` : null, year: string | null = null
  for (const sent of text.split(/(?<=[.!?])\s+|\n+/).filter(x => x.trim())) {
    let ms: string[]
    ;[ms, year] = textMonths(sent, year)
    if (ms.length) cur = ms[ms.length - 1]
    for (const clause of sent.split(/[,;:()]|\s(?:sedangkan|sementara|namun|tetapi|whereas|while|but)\s/i)) {
      const low = clause.toLowerCase()
      const words = [...[...low.matchAll(UP_W)].map(m => [m.index!, 1]), ...[...low.matchAll(DN_W)].map(m => [m.index!, -1])]
      if (!words.length) continue
      for (const [k, rx] of Object.entries(LAB_TXT)) for (const lm of low.matchAll(new RegExp(`\\b(?:${rx})\\b`, 'g'))) {
        const sg = words.reduce((a, b) => (Math.abs(b[0] - lm.index!) < Math.abs(a[0] - lm.index!) ? b : a))[1]
        for (const mm of ms.length ? ms : [cur]) { const want = mm ? dirs[mm]?.[k] : undefined; if (want !== undefined && want !== sg) return `driver direction: ${k} ${mm}` }
      }
    }
    if (ms.length) for (const [lv, rx] of Object.entries(INTENS)) if (rx.test(sent)) {
      const bad = ms.filter(mm => rules[mm] && !rules[mm].has(lv))
      if (bad.length) return `rule month: ${bad.slice(0, 3).join(', ')}`
    }
  }
  return null
}
