import { useEffect, useMemo, useState } from 'react'
import { AppProvider, useApp } from './state'
import { Sidebar, TopBar } from './components/Shell'
import { t } from './i18n'
import { useData, monthKey, monthsBetween, type Meta, type Forecast, type Inflation, type DriverMonth, type Rules, type Summaries } from './data'
import Overview from './tabs/Overview'
import Projection from './tabs/Projection'
import Drivers from './tabs/Drivers'
import News from './tabs/News'
import Macro from './tabs/Macro'
import Performance from './tabs/Performance'
import Method from './tabs/Method'
import Download from './components/Download'

type Bundle = [Meta, Forecast[], Inflation[], DriverMonth[], Rules, Summaries]

function Body() {
  const { lang, tab, month, setMonth } = useApp()
  const { data, error } = useData<Bundle>('meta.json', 'forecasts.json', 'inflation.json', 'drivers_monthly.json', 'rules/policy_rules.json', 'summaries/summaries.json')
  const [dl, setDl] = useState(false)
  const months = useMemo(() => (data ? monthsBetween('2015-02', monthKey(data[0].as_of)) : []), [data])
  useEffect(() => { if (data && !month) setMonth(monthKey(data[0].as_of)) }, [data, month, setMonth])
  return (
    <div className="shell">
      <Sidebar />
      <main className="main" id="main">
        <TopBar months={months} onDownload={data ? () => setDl(true) : undefined} asOf={data?.[0].as_of} />
        {error && <div className="panel placeholder"><p>{t('loadError', lang)}</p></div>}
        {!error && !data && <div className="panel placeholder"><p className="muted">{t('loading', lang)}</p></div>}
        {data && month && (() => {
          const [meta, fc, infl, dm, rules, sums] = data
          switch (tab) {
            case 'overview': return <Overview meta={meta} fc={fc} infl={infl} dm={dm} rules={rules} sums={sums} />
            case 'projection': return <Projection meta={meta} fc={fc} infl={infl} sums={sums} />
            case 'drivers': return <Drivers meta={meta} dm={dm} rules={rules} sums={sums} />
            case 'news': return <News meta={meta} rules={rules} sums={sums} />
            case 'macro': return <Macro meta={meta} sums={sums} />
            case 'performance': return <Performance meta={meta} fc={fc} infl={infl} sums={sums} />
            case 'method': return <Method meta={meta} rules={rules} />
          }
        })()}
        {dl && data && <Download onClose={() => setDl(false)} lastMonth={monthKey(data[0].as_of)} />}
      </main>
    </div>
  )
}

export default function App() {
  return <AppProvider><Body /></AppProvider>
}
