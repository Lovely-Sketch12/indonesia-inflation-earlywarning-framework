export type Lang = 'id' | 'en'

const T = {
  appTitle: { id: 'Indonesia Inflation Early Warning Dashboard', en: 'Indonesia Inflation Early Warning Dashboard' },
  appSub: { id: 'Proyeksi inflasi bulanan, peringatan risiko, penggerak, berita, dan rekomendasi kebijakan berbasis aturan',
            en: 'Monthly inflation forecasts, risk warnings, drivers, news and rule-based policy recommendations' },
  tabOverview: { id: 'Ringkasan', en: 'Overview' },
  tabProjection: { id: 'Proyeksi & Peringatan', en: 'Forecasts & Warnings' },
  tabDrivers: { id: 'Penggerak Inflasi', en: 'Inflation Drivers' },
  tabNews: { id: 'Berita', en: 'News' },
  tabMacro: { id: 'Indikator Makro', en: 'Macro Indicators' },
  tabPerformance: { id: 'Kinerja Forecast', en: 'Forecast Performance' },
  tabMethod: { id: 'Metodologi', en: 'Methodology' },
  collapse: { id: 'Ciutkan menu', en: 'Collapse menu' },
  expand: { id: 'Buka menu', en: 'Expand menu' },
  themeDark: { id: 'Mode gelap', en: 'Dark mode' },
  themeLight: { id: 'Mode terang', en: 'Light mode' },
  month: { id: 'Bulan', en: 'Month' },
  prevMonth: { id: 'Bulan sebelumnya', en: 'Previous month' },
  nextMonth: { id: 'Bulan berikutnya', en: 'Next month' },
  from: { id: 'Dari', en: 'From' },
  to: { id: 'sampai', en: 'to' },
  loading: { id: 'Memuat data…', en: 'Loading data…' },
  loadError: { id: 'Data dashboard tidak ditemukan. Pastikan folder data sudah disalin ke aplikasi.', en: 'Dashboard data not found. Copy the data folder into the app.' },
  // overview
  conditionOf: { id: 'Kondisi', en: 'Conditions in' },
  actual: { id: 'Inflasi aktual (MtM)', en: 'Actual inflation (MtM)' },
  notReleased: { id: 'Belum dirilis BPS', en: 'Not yet released by BPS' },
  released: { id: 'Rilis BPS', en: 'BPS release' },
  sameMonthLastYear: { id: 'Bulan yang sama tahun lalu', en: 'Same month last year' },
  firstForecast: { id: 'Proyeksi pertama untuk bulan ini', en: 'First forecast for this month' },
  error: { id: 'Galat', en: 'Error' },
  trainingPeriod: { id: 'Periode pelatihan: belum ada proyeksi out-of-sample', en: 'Training period: no out-of-sample forecasts' },
  outlook: { id: 'Proyeksi', en: 'Outlook' },
  m1: { id: 'Proyeksi 1 bulan ke depan', en: '1-month-ahead forecast' },
  m3: { id: 'Proyeksi 3 bulan ke depan', en: '3-month-ahead forecast' },
  forTarget: { id: 'untuk', en: 'for' },
  madeOn: { id: 'dibuat', en: 'made' },
  interval80: { id: 'Rentang 80%', en: '80% interval' },
  pHigh: { id: 'Peluang Tinggi', en: 'P(High)' },
  noOutlook: { id: 'Tidak ada proyeksi untuk bulan ini.', en: 'No forecast for this month.' },
  Low: { id: 'Rendah', en: 'Low' },
  Medium: { id: 'Sedang', en: 'Medium' },
  High: { id: 'Tinggi', en: 'High' },
  // AI
  aiTitle: { id: 'Ringkasan AI', en: 'AI summary' },
  modeMonthly: { id: 'Bulanan', en: 'Monthly' },
  modeRange: { id: 'Rentang', en: 'Range' },
  sourceLlm: { id: 'Ditulis AI dari fakta di bawah', en: 'Written by AI from the facts below' },
  sourceTemplate: { id: 'Ringkasan fakta (teks AI tidak lolos pemeriksaan angka)', en: 'Fact summary (the AI text failed the number check)' },
  factsUsed: { id: 'Fakta yang dipakai AI', en: 'Facts used by the AI' },
  noSummary: { id: 'Belum ada ringkasan untuk bulan ini.', en: 'No summary for this month yet.' },
  aiNote: { id: 'AI hanya menjelaskan; tingkat risiko dan rekomendasi berasal dari aturan.', en: 'The AI only explains; risk level and recommendation come from the rules.' },
  pickPreset: { id: 'Pilih rentang', en: 'Choose a range' },
  customRangeSoon: { id: 'Rentang bebas (AI di browser) tersedia di tahap berikutnya.', en: 'Free ranges (AI in the browser) come in the next stage.' },
  // rules
  recTitle: { id: 'Rekomendasi kebijakan (berbasis aturan)', en: 'Policy recommendation (rule-based)' },
  recFor: { id: 'Berdasarkan proyeksi 1 bulan ke depan', en: 'Based on the 1-month-ahead forecast' },
  recRetro: { id: 'Rekomendasi retrospektif (periode pelatihan, dari tingkat aktual)', en: 'Retrospective recommendation (training period, from the actual level)' },
  layerIntensity: { id: 'Intensitas (tingkat risiko)', en: 'Intensity (risk level)' },
  layerArea: { id: 'Area tindakan (penggerak dominan)', en: 'Action area (dominant driver)' },
  layerTopic: { id: 'Detail topik berita', en: 'News topic detail' },
  references: { id: 'Referensi', en: 'References' },
  noRule: { id: 'Tidak ada rekomendasi untuk bulan ini.', en: 'No recommendation for this month.' },
  // charts
  fvaTitle: { id: 'Inflasi aktual vs proyeksi 1 bulan ke depan', en: 'Actual inflation vs 1-month-ahead forecast' },
  fvaNote: { id: 'Proyeksi pertama tiap bulan target (fixed origin). Pita = rentang 80%. Area abu-abu = periode pelatihan.',
             en: 'First forecast of each target month (fixed origin). Band = 80% interval. Grey area = training period.' },
  axisMtM: { id: 'Inflasi MtM (%)', en: 'MtM inflation (%)' },
  seriesActual: { id: 'Aktual (BPS)', en: 'Actual (BPS)' },
  seriesForecast: { id: 'Proyeksi', en: 'Forecast' },
  seriesBand: { id: 'Rentang 80%', en: '80% interval' },
  driversTitle: { id: 'Penggerak bulan ini (SHAP, proyeksi 1 bulan)', en: 'Drivers of this month (SHAP, 1-month forecast)' },
  driversInSample: { id: 'In-sample: model menjelaskan data yang ia pelajari (periode pelatihan).', en: 'In-sample: the model explains data it learned from (training period).' },
  axisPp: { id: 'Kontribusi (poin persentase)', en: 'Contribution (percentage points)' },
  noDrivers: { id: 'Tidak ada data penggerak untuk bulan ini.', en: 'No driver data for this month.' },
  stage2: { id: 'Tab ini dibangun pada tahap 2.', en: 'This tab is built in stage 2.' },
} as const

export type Key = keyof typeof T
export const t = (k: Key, lang: Lang): string => T[k][lang]

export const CAT_LABEL: Record<string, { id: string; en: string }> = {
  persistence: { id: 'Persistensi inflasi', en: 'Inflation persistence' },
  seasonal: { id: 'Musiman / kalender', en: 'Seasonal / calendar' },
  exchange_rate: { id: 'Nilai tukar', en: 'Exchange rate' },
  monetary: { id: 'Moneter (M2, BI Rate)', en: 'Monetary (M2, BI Rate)' },
  oil: { id: 'Minyak', en: 'Oil' },
  news: { id: 'Berita', en: 'News' },
}

export const fmtMonth = (iso: string, lang: Lang): string => {
  const d = new Date(iso.length === 7 ? iso + '-01' : iso)
  return d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}
export const fmtDate = (iso: string, lang: Lang): string =>
  new Date(iso).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const fmtPct = (v: number | null | undefined, lang: Lang, digits = 2, sign = true): string => {
  if (v === null || v === undefined || Number.isNaN(v)) return '–'
  const s = Math.abs(v).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return (sign ? (v > 0 ? '+' : v < 0 ? '−' : '') : v < 0 ? '−' : '') + s
}
