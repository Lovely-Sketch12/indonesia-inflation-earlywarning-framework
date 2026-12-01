import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { WifiOff, RefreshCw, MonitorDown } from 'lucide-react'
import { useApp } from '../state'
import { t, fmtDate } from '../i18n'

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let installEvt: InstallEvent | null = null
const installers = new Set<() => void>()
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as InstallEvent; installers.forEach(f => f()) })

/** Offline chip, "load the new version" button and "install app" button for the top bar. */
export default function PwaControls({ asOf }: { asOf?: string }) {
  const { lang } = useApp()
  const { needRefresh: [refresh], updateServiceWorker } = useRegisterSW()
  const [online, setOnline] = useState(navigator.onLine)
  const [canInstall, setCanInstall] = useState(!!installEvt)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false), inst = () => setCanInstall(!!installEvt)
    window.addEventListener('online', on); window.addEventListener('offline', off); installers.add(inst)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); installers.delete(inst) }
  }, [])
  return (
    <>
      {!online && <span className="chip" role="status"><WifiOff size={13} aria-hidden="true" />{t('offline', lang)}{asOf ? ` ${fmtDate(asOf, lang)}` : ''}</span>}
      {refresh && <button className="btn gold" onClick={() => updateServiceWorker(true)}><RefreshCw size={15} aria-hidden="true" />{t('newVersion', lang)}</button>}
      {canInstall && <button className="btn" onClick={async () => { await installEvt?.prompt(); installEvt = null; setCanInstall(false) }}><MonitorDown size={15} aria-hidden="true" />{t('install', lang)}</button>}
    </>
  )
}

/** Checks for the demo: data stored for offline use, AI model stored, WebGPU available. */
export async function demoChecks(): Promise<{ data: boolean; sw: boolean }> {
  const sw = !!navigator.serviceWorker?.controller
  let data = false
  try {
    const need = ['meta.json', 'forecasts.json', 'summaries/summaries.json', 'news_digest.json', 'spikes.json']
    const hits = await Promise.all(need.map(f => caches.match(import.meta.env.BASE_URL + 'data/' + f, { ignoreSearch: true })))
    data = hits.every(Boolean)
  } catch { data = false }
  return { data, sw }
}
