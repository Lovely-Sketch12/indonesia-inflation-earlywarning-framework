# Early Warning Framework for Indonesian Inflation

Code, data and dashboard for the paper

> **An early warning framework for Indonesian inflation: Hybrid macro–news forecasts, probabilistic warnings and
> fact-grounded summaries**
> Faldi Ilsyah Pratama, I Gede Putra Kusuma Negara and Budiono (manuscript submitted to the *Journal of Business Cycle
> Research*).

The framework forecasts Indonesian month-on-month inflation one and three months ahead from macroeconomic and market
indicators and global news (GDELT), turns the forecasts into **Low / Medium / High** warnings with probabilities,
explains each forecast by its drivers, links it to **rule-based monitoring actions**, and writes **fact-checked
summaries**. Everything is shown in a bilingual (Indonesian / English) dashboard.

- **Dashboard:** https://lovely-sketch12.github.io/indonesia-inflation-earlywarning-framework/
- **Archived version (Zenodo):** v1.0.0, https://doi.org/10.5281/zenodo.25184200 (version used in the paper); all versions: https://doi.org/10.5281/zenodo.25184199

[![DOI](https://zenodo.org/badge/github/1477557886.svg)](https://doi.org/10.5281/zenodo.25184199)

## Main results (test period from October 2022)

- The hybrid model (Elastic Net baseline with an XGBoost residual correction from news and oil prices) lowers RMSE
  relative to the historical mean by 3.7% (one month) and 2.4% (three months); neither difference is statistically
  significant. It is significantly better than the naive and seasonal-naive benchmarks at one month only.
- Removing the news-and-oil correction gives no significant change in accuracy, although news has the largest share of
  the forecast contributions.
- One-month warnings show positive skill against climatology (Brier skill score 0.38) and detect 15 of 19 high-risk
  months, but this advantage is not seen in the validation period.
- All 761 texts written by the language model pass the automated fact checks; manual spot checks still found semantic
  errors, so numerically dense summaries are written by code.

The framework is a monitoring aid to be used alongside analyst judgment, not a standalone decision tool.

## Repository structure

| Folder | Content |
|---|---|
| `notebooks/` | Pipeline in three Colab notebooks (OSEMN: Obtain, Scrub, Explore, Model, iNterpret) |
| `data/` | Daily as-of dataset and model features with data dictionaries (see [`data/README.md`](data/README.md)) |
| `dashboard/` | React + Vite static app (ID/EN, dark/light, offline-capable PWA, in-browser summaries) |
| `dashboard/public/data/` | Dashboard data bundle exported by the pipeline (Steps 13–14) |

### Notebooks

| Notebook | Steps | Content |
|---|---|---|
| `NB1_Data_Obtain_Scrub_Steps_0-7.ipynb` | 0–7 | Macro, market and calendar data; GDELT collection; news cleaning, sentiment and relevance; daily news features; as-of dataset |
| `NB2_Explore_Model_Interpret_Steps_8-12.ipynb` | 8–12 | Exploration, features, walk-forward validation and model choice, test evaluation, warnings, drivers |
| `NB3_Dashboard_Steps_13-15.ipynb` | 13–15 | Dashboard bundle, fact-grounded summaries, publication tables |

Every heavy step has a `RUN_HEAVY` switch. With `RUN_HEAVY = False` (default) a step only reports from saved outputs;
`True` rebuilds it (some steps need a GPU runtime). The notebooks expect the project folder on Google Drive
(`ROOT = "/content/drive/MyDrive/Early Warning Framework INPUT OUTPUT"`) and, for Step 1, a BPS WebAPI key stored in
Colab Secrets as `BPS_API_KEY`. No key is stored in this repository.

## Method in brief

- **Information timing.** One row per forecast origin day; only values published by that day are used.
- **Validation and test.** Walk-forward validation (October 2019 – September 2022); the model is chosen on validation
  and locked. The test period from October 2022 is evaluated once, with Diebold–Mariano tests (HLN correction).
- **Warnings.** Thresholds from the official inflation target pace with a calendar-month seasonal factor; probabilities
  from the empirical error distribution.
- **Drivers.** Exact additive contributions (stage 1 linear, stage 2 TreeSHAP). They explain the model, not economic
  causes.
- **Monitoring rules.** Version 1.1, built from published references (`dashboard/public/data/rules/policy_rules.json`).
- **Summaries.** Qwen2.5-7B-Instruct (Colab) for monthly and preset-range texts, checked against a fact sheet;
  overviews and the performance summary are written by code. Free date ranges in the dashboard are summarised in the
  browser by Qwen2.5-3B-Instruct, with Qwen2.5-1.5B-Instruct and a fact template as fallbacks (WebLLM).

## Run the dashboard locally

```bash
cd dashboard
npm ci
npm run dev        # development
npm run build      # production build in dashboard/dist
```

## Licences

- **Code:** MIT (`LICENSE`).
- **Data, documentation and figures:** CC BY 4.0 (`LICENSE-DATA.md`), subject to the terms of the original data
  sources (BPS, Bank Indonesia, Yahoo Finance, FRED, GDELT). The raw USD/IDR level series from Yahoo Finance is not
  redistributed in `data/`; see `data/README.md`.
- **Language models** are not stored in this repository; they are downloaded from Hugging Face when used and keep their
  own licences: Qwen2.5-7B-Instruct and Qwen2.5-1.5B-Instruct under Apache 2.0, Qwen2.5-3B-Instruct under the Qwen
  Research License.

## How to cite

Please cite the paper once published. Until then, cite this repository (see also `CITATION.cff`):

Pratama, F. I., Negara, I. G. P. K., & Budiono. (2026). *Early warning framework for Indonesian inflation* (Version
1.0.0) [Code, data and dashboard]. Zenodo. https://doi.org/10.5281/zenodo.25184200

## Contributing

Issues and pull requests are welcome, for example on new data sources (domestic news, administered prices),
calibration of the warning probabilities, or evaluation of the summaries.
