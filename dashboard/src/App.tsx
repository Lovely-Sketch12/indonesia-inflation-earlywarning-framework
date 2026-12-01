import { useEffect, useMemo } from 'react'
import { AppProvider, useApp } from './state'
import { Sidebar, TopBar } from './components/Shell'
import { t } from './i18n'
import { useData, monthKey, monthsBetween, type Meta, type Forecast, type Inflation, type DriverMonth, type Rules, type Summaries } from './data'
import Overview from './tabs/Overview'

type Bundle = [Meta, Forecast[], Inflation[], DriverMonth[], Rules, Summaries]

function Body() {
  const { lang, tab, month, setMonth } = useApp()
  const { data, error } = useData<Bundle>('meta.json', 'forecasts.json', 'inflation.json', 'drivers_monthly.json', 'rules/policy_rules.json', 'summaries/summaries.json')
  const months = useMemo(() => (data ? monthsBetween('2015-02', monthKey(data[0].as_of)) : []), [data])
  useEffect(() => { if (data && !month) setMonth(monthKey(data[0].as_of)) }, [data, month, setMonth])
  return (
    <div className="shell">
      <Sidebar />
      <main className="main" id="main">
        <TopBar months={months} />
        {error && <div className="panel placeholder"><p>{t('loadError', lang)}</p></div>}
        {!error && !data && <div className="panel placeholder"><p className="muted">{t('loading', lang)}</p></div>}
        {data && month && tab === 'overview' && <Overview meta={data[0]} fc={data[1]} infl={data[2]} dm={data[3]} rules={data[4]} sums={data[5]} />}
        {data && tab !== 'overview' && <div className="panel placeholder"><p className="muted">{t('stage2', lang)}</p></div>}
      </main>
    </div>
  )
}

export default function App() {
  return <AppProvider><Body /></AppProvider>
}
