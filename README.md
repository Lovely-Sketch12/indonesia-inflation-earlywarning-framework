# Early Warning Framework for Indonesian Inflation

Monthly inflation forecasts for Indonesia (1-month and 3-month horizons) from news (GDELT), oil, macro and calendar data,
turned into **Low / Medium / High** warnings, explained with SHAP drivers, and linked to **rule-based policy recommendations**.
The results are shown in the **Indonesia Inflation Early Warning Dashboard**.

- Dashboard: https://lovely-sketch12.github.io/indonesia-inflation-earlywarning-framework/ (published after review)
- Author: Faldi Ilsyah Pratama (BINUS University and Universitas Padjadjaran)

## What is in this repository

| Folder | Content |
|---|---|
| `dashboard/` | React + Vite static app (glass design, ID/EN, dark/light, offline-capable PWA, AI summaries) |
| `dashboard/public/data/` | Dashboard data bundle exported by the pipeline (Steps 13–14) |
| `notebooks/` | The pipeline notebooks (OSEMN: Obtain, Scrub, Explore, Model, iNterpret) |

## Method in brief

- Walk-forward validation (October 2019 – September 2022), no k-fold; the model is chosen on validation and locked.
- Test period from October 2022, evaluated once (refit every 3 months), with Diebold–Mariano tests (HLN correction).
- Warnings: BI inflation-target pace plus a calendar-month seasonal factor; probabilities from the error distribution.
- Drivers: exact additive contributions (stage 1 linear, stage 2 TreeSHAP). Drivers explain the model, not economic causes.
- AI summaries: Qwen2.5-7B-Instruct (Colab) for monthly and preset-range views; Qwen2.5-3B/1.5B in the browser (WebLLM)
  for free ranges. Every number is checked against the facts; the AI cannot change the risk level or the recommendation.

## Run the dashboard locally

```bash
cd dashboard
npm ci
npm run dev        # development
npm run build      # production build in dashboard/dist
```

## Licence

- Code: MIT (see `LICENSE`).
- Data and documentation: CC BY 4.0 (see `LICENSE-DATA.md`).

## How to cite

Pratama, F. I. (2026). *Indonesia Inflation Early Warning Dashboard* [Software and data]. GitHub.
https://github.com/Lovely-Sketch12/indonesia-inflation-earlywarning-framework
