# Data

Daily datasets behind the paper *An early warning framework for Indonesian inflation: Hybrid macro–news forecasts,
probabilistic warnings and fact-grounded summaries*. They are exported from the pipeline notebooks without changes,
except that the raw USD/IDR level series is removed (see [USD/IDR](#usdidr)).

| File | Rows × columns | Built in | Content |
|---|---|---|---|
| `asof_daily_dataset.csv` | 4,294 × 75 | NB1, Step 7 | Daily as-of dataset, 19 Feb 2015 – 21 Nov 2026: labels, two targets, macro and market values, calendar, 60 news features |
| `asof_daily_dataset_dictionary.csv` | 75 × 6 | NB1, Step 7 | Description, unit, source, frequency and availability of each column |
| `asof_daily_availability.csv` | 75 × 10 | NB1, Step 7 | Coverage and timing checks per column (first and last day, age, forward fills, use before release) |
| `model_features_daily.csv` | 4,253 × 102 | NB2, Step 9 | Model features from 1 Apr 2015 (news warm-up removed): inflation lags, macro and market changes, calendar, news windows |
| `model_features_daily_dictionary.csv` | 102 × 7 | NB2, Step 9 | Role (label, target, model, display, benchmark), block, news set, horizon and description of each column |

## Key rules

- **One row per forecast origin day.** On day *t* only values published by *t* are used.
  BPS and Bank Indonesia monthly values enter on their release day; USD/IDR, Brent and news of day *d* enter on *d* + 1;
  calendar values are known in advance.
- **Targets.** `target_m1` is the month-on-month inflation of the first month not yet released on day *t*;
  `target_m3` is the month two months after it.
- **Periods.** `period` = `train` before 1 Oct 2022 and `test` from 1 Oct 2022 (1,513 test days).
- **Missing release dates.** Inflation for May 2015 and June 2024 has no documented release date; the longest observed
  lag (10 days after month end) is used.
- **Model inputs.** In `model_features_daily.csv` only columns with role `model` are model inputs. Columns with role
  `display` keep original units for the dashboard and are never used by the models.

## USD/IDR

The USD/IDR exchange rate comes from Yahoo Finance (ticker `IDR=X`). To respect the provider's terms, **the raw level
series is not redistributed here**: `usd_idr` is removed from `asof_daily_dataset.csv` and `show_usd_idr` from
`model_features_daily.csv`. The derived model inputs `usd_idr_chg30d` and `usd_idr_chg90d` (log changes over 30 and
90 days, in %) are kept, so the models can be re-estimated from these files.

To rebuild the level series, run NB1 Step 2 with `RUN_HEAVY = True`, which downloads `IDR=X` again, and then Step 7,
which applies the same as-of rule (close of trading day *d* available from *d* + 1, last value carried forward). Values downloaded later can
differ slightly if Yahoo Finance revises its history.

## Sources

| Data | Source |
|---|---|
| Month-on-month CPI inflation, BI policy rate, money supply (M2) | Statistics Indonesia (BPS); Bank Indonesia, SEKI |
| USD/IDR | Yahoo Finance, `IDR=X` (level not redistributed) |
| Brent crude oil price | FRED, `DCOILBRENTEU` (U.S. Energy Information Administration) |
| News metadata | The GDELT Project, GDELT 2.0 Global Knowledge Graph |
| Holidays and inflation targets | `holidays` 0.108 (official SKB calendar); Ministry of Finance regulations (PMK) |

Each source keeps its own terms of use. Article text is not stored; news features are daily aggregates.

## Licence

The files in this folder are released under CC BY 4.0 (see `../LICENSE-DATA.md`), subject to the terms of the
underlying sources listed above.
