import { ClipboardCheck } from 'lucide-react'
import { useApp } from '../state'
import { fmtDate, fmtMonth } from '../i18n'
import type { Meta, Rules } from '../data'
import DemoReady from '../components/DemoReady'

const REPO = 'https://github.com/Lovely-Sketch12/indonesia-inflation-earlywarning-framework'
const EVAL_FORM = ''   // Google Form (SUS + expert questions): link added when ready

const C = {
  id: {
    s1: 'Apa yang ditampilkan', p1: 'Dashboard ini memproyeksikan inflasi bulanan Indonesia (MtM) untuk bulan berjalan yang belum dirilis (proyeksi 1 bulan) dan tiga bulan ke depan (proyeksi 3 bulan), mengubahnya menjadi peringatan Rendah, Sedang, atau Tinggi, menjelaskan penggeraknya, dan memberi rekomendasi kebijakan berbasis aturan.',
    sH: 'Arti "proyeksi 1 bulan" dan "proyeksi 3 bulan"', pH: 'Proyeksi 1 bulan menargetkan bulan berikutnya yang akan dirilis BPS; karena inflasi suatu bulan dirilis pada awal bulan sesudahnya, target ini biasanya adalah bulan yang sedang berjalan. Proyeksi 3 bulan menargetkan bulan kedua setelah target itu. Contoh: proyeksi yang dibuat pada akhir November menargetkan November (1 bulan) dan Januari (3 bulan). Setiap proyeksi selalu ditampilkan bersama nama bulan targetnya.',
    s2: 'Data', l2: ['Inflasi bulanan BPS beserta tanggal rilisnya.', 'Indikator makro dan pasar: BI Rate, M2, kurs USD/IDR, harga minyak Brent.', 'Berita GDELT (global, nasional, dan berita internasional tentang Indonesia): volume, pangsa topik, dan sentimen.', 'Kalender (misalnya Ramadan dan Idulfitri).'],
    s3: 'Model dan validasi', l3: ['Kerangka kerja OSEMN: Obtain, Scrub, Explore, Model, iNterpret.', 'Kandidat: Elastic Net, XGBoost, LSTM, dan Hybrid (tahap 1 Elastic Net pada riwayat inflasi dan kalender; tahap 2 XGBoost pada sisa galat dengan fitur berita dan minyak). Pembanding: naive, seasonal naive, rata-rata historis.', 'Validasi walk-forward (Oktober 2019 – September 2022), tanpa k-fold; baris latih hanya dipakai jika targetnya sudah dirilis sebelum blok dimulai.', 'Model dipilih dari kinerja validasi, lalu dikunci. Periode uji (sejak Oktober 2022) dievaluasi sekali, dengan refit tiap 3 bulan dan uji Diebold–Mariano (koreksi HLN).'],
    s4: 'Peringatan', p4: 'Ambang tingkat risiko berasal dari laju bulanan sasaran inflasi BI ditambah faktor musiman bulan kalender (dihitung dari Januari 2015 – September 2022), dengan pita ±1 poin persentase. Peluang Rendah/Sedang/Tinggi berasal dari sebaran galat (conformal), dan titik potongnya dipilih pada periode validasi.',
    s5: 'Penggerak (SHAP)', p5: 'Kontribusi tiap kelompok indikator dihitung secara eksak: koefisien × nilai terstandar untuk tahap 1 dan TreeSHAP × λ untuk tahap 2. Penggerak menjelaskan apa yang dibaca model, bukan bukti sebab-akibat ekonomi. Untuk periode pelatihan (Februari 2015 – September 2019) penggerak bersifat in-sample.',
    s6: 'Rekomendasi berbasis aturan', p6: 'Tiga lapis: intensitas (tingkat risiko), area tindakan (penggerak dominan, kontribusi positif terbesar ≥ {mat} pp), dan detail topik berita. Pada periode pelatihan rekomendasi bersifat retrospektif (dari tingkat aktual).',
    s7: 'Ringkasan AI', p7: 'Ringkasan ditulis oleh Qwen2.5-7B-Instruct (terbuka, gratis) hanya dari fakta tampilan itu. Setiap angka diperiksa terhadap fakta; jika gagal, dipakai ringkasan fakta. AI tidak dapat mengubah tingkat risiko atau rekomendasi. Kata "tampaknya didorong oleh" hanya dipakai jika inflasi aktual sudah rilis.',
    s8: 'Keterbatasan', l8: ['Model tidak memperkirakan perubahan harga yang diatur pemerintah (misalnya diskon listrik awal 2025).', 'Di periode uji, rentang 80% mencakup sekitar 70% realisasi.', 'Keunggulan model atas rata-rata historis tidak signifikan secara statistik; peringatan memberi nilai tambah dibanding klimatologi.'],
    s9: 'Cara mengutip', s10: 'Lisensi', p10: 'Kode: MIT. Data dan dokumentasi: CC BY 4.0.', s11: 'Penilaian ahli', p11: 'Bantu evaluasi dashboard ini dengan mengisi kuesioner singkat (SUS dan pertanyaan ahli).', btn: 'Beri penilaian', soon: 'Tautan kuesioner menyusul.',
    meta: 'Data per', news: 'berita sampai', rel: 'inflasi terakhir yang dirilis',
  },
  en: {
    s1: 'What is shown', p1: 'This dashboard forecasts Indonesian monthly inflation (MtM) for the current, not yet released month (1-month forecast) and three months ahead (3-month forecast), turns it into Low, Medium or High warnings, explains the drivers and gives rule-based policy recommendations.',
    sH: 'What "1-month" and "3-month" forecasts mean', pH: 'The 1-month forecast targets the next month to be released by BPS; because a month\'s inflation is released early the following month, this is usually the current month. The 3-month forecast targets the second month after that target. Example: a forecast made in late November targets November (1-month) and January (3-month). Every forecast is shown with the name of its target month.',
    s2: 'Data', l2: ['BPS monthly inflation with its release dates.', 'Macro and market indicators: BI Rate, M2, USD/IDR, Brent oil price.', 'GDELT news (global, national, and international news about Indonesia): volume, topic shares and sentiment.', 'Calendar (e.g. Ramadan and Eid).'],
    s3: 'Models and validation', l3: ['OSEMN framework: Obtain, Scrub, Explore, Model, iNterpret.', 'Candidates: Elastic Net, XGBoost, LSTM and a Hybrid (stage 1 Elastic Net on inflation history and calendar; stage 2 XGBoost on the residuals with news and oil features). Benchmarks: naive, seasonal naive, historical mean.', 'Walk-forward validation (October 2019 – September 2022), no k-fold; training rows are used only if their target was released before the block starts.', 'The model is chosen on validation and locked. The test period (from October 2022) is evaluated once, refitting every 3 months, with Diebold–Mariano tests (HLN correction).'],
    s4: 'Warnings', p4: 'Level thresholds come from the monthly pace of the BI inflation target plus the calendar-month seasonal factor (estimated on January 2015 – September 2022), with a ±1 percentage-point band. Low/Medium/High probabilities come from the error distribution (conformal), with cutoffs chosen on validation.',
    s5: 'Drivers (SHAP)', p5: 'Each indicator group\'s contribution is exact: coefficient × standardised value for stage 1 and TreeSHAP × λ for stage 2. Drivers explain what the model reads, not proof of economic causes. In the training period (February 2015 – September 2019) drivers are in-sample.',
    s6: 'Rule-based recommendations', p6: 'Three layers: intensity (risk level), action area (dominant driver, the largest positive contribution ≥ {mat} pp) and news-topic detail. In the training period recommendations are retrospective (from the actual level).',
    s7: 'AI summaries', p7: 'Summaries are written by Qwen2.5-7B-Instruct (open, free) only from the facts of each view. Every number is checked against the facts; if the check fails, a fact summary is used. The AI cannot change the risk level or the recommendation. Words like "appears to be driven by" are used only once the actual inflation is released.',
    s8: 'Limitations', l8: ['The model does not foresee government-administered price changes (e.g. the electricity discount of early 2025).', 'In the test period the 80% interval covered about 70% of outcomes.', 'The model\'s edge over the historical mean is not statistically significant; the warnings add skill over climatology.'],
    s9: 'How to cite', s10: 'Licence', p10: 'Code: MIT. Data and documentation: CC BY 4.0.', s11: 'Expert evaluation', p11: 'Help evaluate this dashboard with a short questionnaire (SUS and expert questions).', btn: 'Give a rating', soon: 'The questionnaire link will follow.',
    meta: 'Data as of', news: 'news to', rel: 'last released inflation',
  },
}

export default function Method({ meta, rules }: { meta: Meta; rules: Rules }) {
  const { lang } = useApp()
  const c = C[lang]
  const cite = `Pratama, F. I. (${meta.as_of.slice(0, 4)}). Indonesia Inflation Early Warning Dashboard [Software and data]. GitHub. ${REPO}`
  return (
    <div className="grid g-2">
      <section className="panel prose">
        <p className="muted small" style={{ marginTop: 0 }}>{c.meta} {fmtDate(meta.as_of, lang)}, {c.news} {fmtDate(meta.news_end, lang)}, {c.rel} {fmtMonth(meta.last_released_month, lang)}.</p>
        <h3>{c.s1}</h3><p>{c.p1}</p>
        <h3>{c.sH}</h3><p>{c.pH}</p>
        <h3>{c.s2}</h3><ul>{c.l2.map(x => <li key={x}>{x}</li>)}</ul>
        <h3>{c.s3}</h3><ul>{c.l3.map(x => <li key={x}>{x}</li>)}</ul>
        <h3>{c.s4}</h3><p>{c.p4}</p>
        <h3>{c.s5}</h3><p>{c.p5}</p>
        <h3>{c.s6}</h3><p>{c.p6.replace('{mat}', String(rules.materiality_pp).replace('.', lang === 'id' ? ',' : '.'))}</p>
        <h3>{c.s7}</h3><p>{c.p7}</p>
        <h3>{c.s8}</h3><ul>{c.l8.map(x => <li key={x}>{x}</li>)}</ul>
      </section>
      <div className="grid" style={{ alignContent: 'start' }}>
        <DemoReady />
        <section className="panel prose">
          <h3 style={{ marginTop: 0 }}>{c.s11}</h3><p>{c.p11}</p>
          {EVAL_FORM ? <a className="btn gold" href={EVAL_FORM} target="_blank" rel="noopener noreferrer"><ClipboardCheck size={16} aria-hidden="true" />{c.btn}</a>
            : <><button className="btn gold" disabled style={{ opacity: .6, cursor: 'default' }}><ClipboardCheck size={16} aria-hidden="true" />{c.btn}</button><p className="note">{c.soon}</p></>}
        </section>
        <section className="panel prose">
          <h3 style={{ marginTop: 0 }}>{c.s9}</h3><p><code style={{ whiteSpace: 'normal' }}>{cite}</code></p>
          <h3>{c.s10}</h3><p>{c.p10}</p>
          <h3>{lang === 'id' ? 'Referensi aturan' : 'Rule references'}</h3>
          <ul className="small">{rules.references.map(r => <li key={r}>{r}</li>)}</ul>
        </section>
      </div>
    </div>
  )
}
