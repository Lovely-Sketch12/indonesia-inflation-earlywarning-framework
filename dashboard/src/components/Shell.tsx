import { useState } from 'react'
import { LayoutDashboard, TrendingUp, Activity, Newspaper, Landmark, Target, BookOpen, Sun, Moon, PanelLeftClose, PanelLeftOpen, ChevronLeft, ChevronRight, ShieldCheck, ShieldAlert, ShieldX, Download } from 'lucide-react'
import { useApp, type Tab } from '../state'
import { t, type Lang, type Key } from '../i18n'
import type { Level } from '../data'
import PwaControls from './Pwa'

const TABS: { id: Tab; key: Key; Icon: typeof LayoutDashboard }[] = [
  { id: 'overview', key: 'tabOverview', Icon: LayoutDashboard },
  { id: 'projection', key: 'tabProjection', Icon: TrendingUp },
  { id: 'drivers', key: 'tabDrivers', Icon: Activity },
  { id: 'news', key: 'tabNews', Icon: Newspaper },
  { id: 'macro', key: 'tabMacro', Icon: Landmark },
  { id: 'performance', key: 'tabPerformance', Icon: Target },
  { id: 'method', key: 'tabMethod', Icon: BookOpen },
]

export function Sidebar() {
  const { lang, tab, setTab, theme, setTheme } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <nav className={`rail${open ? ' open' : ''}`} aria-label="Menu">
      <div className="brand">
        <div className="mark" aria-hidden="true">EW</div>
        <div className="name label">Inflation<br />Early Warning</div>
      </div>
      {TABS.map(({ id, key, Icon }) => (
        <button key={id} className={`bubble${tab === id ? ' active' : ''}`} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} title={t(key, lang)}>
          <Icon aria-hidden="true" /><span className="label">{t(key, lang)}</span>
        </button>
      ))}
      <div className="spacer" />
      <button className="bubble toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title={t(theme === 'dark' ? 'themeLight' : 'themeDark', lang)}>
        {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}<span className="label">{t(theme === 'dark' ? 'themeLight' : 'themeDark', lang)}</span>
      </button>
      <button className="bubble toggle" onClick={() => setOpen(!open)} aria-expanded={open} title={t(open ? 'collapse' : 'expand', lang)}>
        {open ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}<span className="label">{t(open ? 'collapse' : 'expand', lang)}</span>
      </button>
    </nav>
  )
}

export function LangToggle() {
  const { lang, setLang } = useApp()
  return (
    <div className="seg" role="group" aria-label="Bahasa / Language">
      {(['id', 'en'] as Lang[]).map(l => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
    </div>
  )
}

/** Month-and-year picker (two selects) with previous / next buttons. */
export function MonthPicker({ value, months, onChange, label }: { value: string; months: string[]; onChange: (m: string) => void; label: string }) {
  const { lang } = useApp()
  const i = months.indexOf(value)
  const years = [...new Set(months.map(m => m.slice(0, 4)))]
  const [y, mo] = value.split('-')
  const inYear = months.filter(m => m.startsWith(y))
  const monthName = (m: string) => new Date(`2000-${m}-01`).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'short', timeZone: 'UTC' })
  return (
    <div className="month" role="group" aria-label={label}>
      <select aria-label={t('month', lang)} value={mo} onChange={e => onChange(`${y}-${e.target.value}`)}>
        {inYear.map(m => <option key={m} value={m.slice(5)}>{monthName(m.slice(5))}</option>)}
      </select>
      <select aria-label="Tahun / Year" value={y} onChange={e => {
        const want = `${e.target.value}-${mo}`
        onChange(months.includes(want) ? want : months.filter(m => m.startsWith(e.target.value)).slice(-1)[0])
      }}>
        {years.map(yy => <option key={yy} value={yy}>{yy}</option>)}
      </select>
      <button className="iconbtn" onClick={() => onChange(months[i - 1])} disabled={i <= 0} aria-label={t('prevMonth', lang)}><ChevronLeft size={16} /></button>
      <button className="iconbtn" onClick={() => onChange(months[i + 1])} disabled={i >= months.length - 1} aria-label={t('nextMonth', lang)}><ChevronRight size={16} /></button>
    </div>
  )
}

export function TopBar({ months, onDownload, asOf }: { months: string[]; onDownload?: () => void; asOf?: string }) {
  const { lang, tab, month, setMonth } = useApp()
  const key = TABS.find(x => x.id === tab)!.key
  return (
    <header className="topbar">
      <div className="title">
        <h1>{t(key, lang)}</h1>
        <p className="muted small">{t('appTitle', lang)}</p>
      </div>
      <div className="controls">
        <PwaControls asOf={asOf} />
        {months.length > 0 && <MonthPicker value={month} months={months} onChange={setMonth} label={t('month', lang)} />}
        {onDownload && <button className="btn" onClick={onDownload}><Download size={16} aria-hidden="true" />{t('download', lang)}</button>}
        <LangToggle />
        <div className="logos">
          <img src={import.meta.env.BASE_URL + 'assets/logo-binus.jpg'} alt="BINUS University" />
          <img src={import.meta.env.BASE_URL + 'assets/logo-unpad.png'} alt="Universitas Padjadjaran" />
        </div>
      </div>
    </header>
  )
}

export function LevelBadge({ level, lang }: { level: Level | null | undefined; lang: Lang }) {
  if (!level) return null
  const Icon = level === 'High' ? ShieldX : level === 'Medium' ? ShieldAlert : ShieldCheck
  return <span className={`level ${level}`}><Icon aria-hidden="true" />{t(level, lang)}</span>
}
