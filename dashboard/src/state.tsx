import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Lang } from './i18n'

export type Tab = 'overview' | 'projection' | 'drivers' | 'news' | 'macro' | 'performance' | 'method'
interface AppState {
  lang: Lang; setLang: (l: Lang) => void
  theme: 'dark' | 'light'; setTheme: (t: 'dark' | 'light') => void
  tab: Tab; setTab: (t: Tab) => void
  month: string; setMonth: (m: string) => void           // selected month, YYYY-MM
}
const Ctx = createContext<AppState | null>(null)

const stored = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const save = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } }

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangS] = useState<Lang>(stored('ew-lang', 'id') as Lang)
  const [theme, setThemeS] = useState<'dark' | 'light'>(stored('ew-theme', 'dark') as 'dark' | 'light')
  const [tab, setTab] = useState<Tab>('overview')
  const [month, setMonth] = useState<string>('')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = (l: Lang) => { setLangS(l); save('ew-lang', l) }
  const setTheme = (t: 'dark' | 'light') => { setThemeS(t); save('ew-theme', t) }
  return <Ctx.Provider value={{ lang, setLang, theme, setTheme, tab, setTab, month, setMonth }}>{children}</Ctx.Provider>
}
export const useApp = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('AppProvider missing')
  return c
}
