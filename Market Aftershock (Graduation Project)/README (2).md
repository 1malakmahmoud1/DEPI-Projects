# MARKET AFTERSHOCK

### Geopolitical Risk Analysis & Financial Market Forecasting

**Digital Egypt Pioneers Initiative (DEPI) — AI & Data Science Track**

Market Aftershock is an end-to-end academic data science project that investigates whether geopolitical information adds predictive value to historical financial-market data. It combines large-scale geopolitical event data, financial time series, reproducible machine learning experiments, daily automated prediction, and an interactive dashboard.

> **Research question:** Can incorporating geopolitical events into financial forecasting models improve predictions of market volatility and price direction?

| Study period | Financial markets | Data sources | Final models | Forecast horizon |
|---|---:|---:|---:|---:|
| Jan 2010 – Nov 2026 | 4 | 6 datasets | 16 | 5 trading sessions |

## Table of Contents

- [Project Objectives](#project-objectives)
- [Datasets](#datasets)
- [Project Workflow](#project-workflow)
- [Data Engineering and Analysis](#data-engineering-and-analysis)
- [Point-in-Time Data and Feature Engineering](#point-in-time-data-and-feature-engineering)
- [Machine Learning](#machine-learning)
- [Final Results](#final-results)
- [Model Explainability](#model-explainability)
- [Automated Prediction and Dashboard](#automated-prediction-and-dashboard)
- [Project Files and Getting Started](#project-files-and-getting-started)
- [Limitations and Future Work](#limitations-and-future-work)
- [Project Team](#project-team)

## Project Objectives

- Examine how financial markets behave during geopolitical uncertainty and selected global crises.
- Collect, clean, validate, aggregate, and integrate financial and geopolitical data at daily frequency.
- Forecast the magnitude of future market volatility and classify the direction of price movements.
- Compare a financial-only Baseline against an Extended model containing additional geopolitical features.
- Reduce look-ahead bias with point-in-time data and chronological model evaluation.
- Automate the prediction process and communicate results through a dashboard.

The project distinguishes historical association from causal impact and evaluates forecasts against simple reference models. It is not an automated trading system.

## Datasets

The research uses **four financial markets** and **two geopolitical data sources**.

| Dataset | Source | Description | Historical records |
|---|---|---|---:|
| Gold | GoldPrice.com; historical GitHub cross-check | Gold price in USD per troy ounce | 4,243 |
| S&P 500 | Historical SP500.csv and [FRED](https://fred.stlouisfed.org/series/SP500) | Daily equity index level | 4,246 |
| Brent Oil | [FRED — DCOILBRENTEU](https://fred.stlouisfed.org/series/DCOILBRENTEU) | Brent spot price, USD per barrel | 4,275 |
| Broad US Dollar Index | [FRED — DTWEXBGS](https://fred.stlouisfed.org/series/DTWEXBGS) | Nominal trade-weighted broad dollar index (not DXY) | 4,205 |
| Geopolitical Risk Index (GPR) | Caldara & Iacoviello, GPR historical workbook | Daily geopolitical risk indicator | 6,164 |
| GDELT Events | [The GDELT Project](https://www.gdeltproject.org/) | Global event categories, conflict intensity, tone and media attention | 223,295,892 extracted rows |

Historical coverage varies by source. The master calendar spans **1 January 2010 to 27 November 2026** (6,175 calendar dates). The point-in-time modeling frame begins in April 2013 because of archive availability.

[ALFRED](https://alfred.stlouisfed.org/) vintage data are used to reconstruct historical availability of Brent and dollar observations. GPR supports retrospective analysis but is excluded from the final forecasting features because its historical publication timing could not be reliably established.

## Project Workflow

```mermaid
flowchart TD
    A["Problem definition & source collection"] --> B["Big-data extraction, cleaning & validation"]
    B --> C["EDA, daily aggregation & integration"]
    C --> D["Feature engineering & integrated analysis"]
    D --> E["Leakage review & point-in-time preprocessing"]
    E --> F["Target definition & Baseline / Extended experiments"]
    F --> G["Chronological training, CV, tuning & evaluation"]
    G --> H["SHAP explainability & model saving"]
    H --> I["Daily source updates & prediction engine"]
    I --> J["Python API & interactive dashboard"]
    I --> K["Source freshness, logging & scheduling"]
    K --> J
```

| Phase | Implemented steps |
|---|---|
| 1. Data acquisition | 1. Problem Definition · 2. Data Collection · 3. Big Data Extraction |
| 2. Data quality | 4. Data Understanding · 5. Data Cleaning · 6. Data Validation · 7. Exploratory Data Analysis |
| 3. Integration | 8. Daily Aggregation · 9. Data Integration · 10. Feature Engineering · 11. Integrated EDA |
| 4. ML preparation | 12. Data Leakage Review · 13. Point-in-Time Data · 14. Data Preprocessing · 15. Target Definition · 16. Baseline & Extended Models |
| 5. Experiments and training | 17. Feature Redundancy · 18. Geopolitical Risk vs. Volatility · 19. Event Study · 20. Model Training · 21. Time Series Cross-Validation · 22. Hyperparameter Tuning |
| 6. Evaluation | 23. Model Evaluation · 24. Model Selection · 25. Final Testing · 26. SHAP Explainability |
| 7. Operations | 27. Model Saving · 28. Prediction Engine · 29. Daily Data Updates · 30. Automated Pipeline · 31. Source Monitoring · 32. Daily Scheduling |
| 8. Dashboard | 33. Dashboard Development · 34. Dashboard Integration |

## Data Engineering and Analysis

### Cleaning, validation and big-data extraction

- Standardized dates, numeric fields, data types and source schemas.
- Audited missing values, duplicate dates, positive prices, coverage and outliers.
- Processed 5,004 GDELT archive files, selecting 18 fields from the historical extract.
- Stored the cleaned GDELT extract in Parquet (approximately 5.54 GiB).
- Aggregated 223 million+ extracted rows into daily counts, event categories, Goldstein scores, tone and media-attention indicators. Extracted rows are not necessarily unique events.
- Built a 6,175-day integrated master calendar with one-to-one date joins and separate market-observation flags.

Market returns and target windows use genuinely observed trading sessions. Missing observations are not treated as zero returns or artificial trading sessions.

### Exploratory data analysis (EDA)

EDA covered price trends, returns, return distributions, rolling volatility, maximum drawdown, correlations, risk quartiles and geopolitical event indicators.

| Market | Historical daily return volatility | Maximum drawdown |
|---|---:|---:|
| Gold | 1.06% | −44.62% |
| S&P 500 | 1.08% | −33.93% |
| Brent Oil | 2.74% | −92.88% |
| Broad US Dollar Index | 0.32% | −12.39% |

Supplementary experiments examined feature redundancy, geopolitical indicators versus future volatility, and event windows for Gold and the S&P 500. Selected historical episodes were compared across **10 trading sessions before, 5 initial sessions and 10 sessions after**.

## Point-in-Time Data and Feature Engineering

A separate point-in-time dataset was created for forecasting, rather than directly training on the retrospective EDA dataset.

### Leakage prevention

- Used ALFRED historical vintages with a conservative two-calendar-day availability rule for Brent and Dollar.
- Applied a conservative GDELT archive delay and flagged unavailable observations.
- Used previously observed Gold and S&P 500 prices rather than unavailable same-day closing prices.
- Excluded GPR from final predictors because historical publication timing could not be established with sufficient confidence.
- Removed outcomes and inappropriate same-day information from predictors.
- Fitted preprocessing on training data and purged target windows crossing chronological split boundaries.

These rules reduce leakage but do not establish exact historical delivery times for every source.

### Feature sets

| Baseline | Extended |
|---|---|
| 42 original financial/calendar/availability predictors | Same 42 predictors + 5 GDELT predictors (47 total) |

The financial features include previous prices, lagged returns, rolling moving averages, historical volatility, source observation age, availability flags and cyclical calendar features.

The five additional point-in-time geopolitical predictors are:

```text
Geo_AvgGoldstein
Geo_ConflictRatio
Geo_MaterialConflictRatio
Geo_EventIntensity
Geo_Missing_Flag
```

## Machine Learning

For each of the four markets, both Baseline and Extended feature sets were evaluated for two forecasting tasks: **4 markets × 2 tasks × 2 feature sets = 16 fitted models**.

### Prediction targets

- **Volatility regression:** Predict the standard deviation of percentage returns over the next five observed trading sessions, measuring the magnitude of price fluctuations.
- **Price direction classification:** Predict whether the price at the end of the five-session window is higher than the price immediately before the window (`UP` or `NOT_UP`). The classifier also outputs an estimated probability of `UP`.

Five trading sessions are not necessarily five calendar days.

### Chronological evaluation

| Partition | Period | Purpose |
|---|---|---|
| Training | Before 2023 | Fitting and time-series cross-validation |
| Validation | 2023–2024 | Model selection and configuration checks |
| Final test | 2025 onward | Held-out comparison |

Baseline and Extended variants are compared on matched dates and target values. Candidate regression models were screened using purged time-series cross-validation, with preprocessing fitted within the corresponding training folds. Historical-mean and persistence forecasts were used as simple benchmarks.

### Final selected models

| Market | Volatility regression (B & E) | Direction classification (B & E) |
|---|---|---|
| Gold | Ridge Regression | Logistic Regression |
| S&P 500 | Random Forest | Logistic Regression |
| Brent Oil | Regularized Histogram Gradient Boosting | Logistic Regression |
| Broad US Dollar Index | Ridge Regression | Logistic Regression |

Regression preprocessing includes median imputation, missingness indicators, constant-feature removal and robust scaling where appropriate. The direction pipelines use median imputation, StandardScaler and Logistic Regression.

## Final Results

### Volatility prediction

Held-out RMSE comparison (volatility target in percentage-point units; lower is better):

| Market | Baseline RMSE | Extended RMSE | RMSE reduction | Paired DM p-value | Best simple benchmark RMSE |
|---|---:|---:|---:|---:|---:|
| Gold | 0.748053 | 0.747153 | 0.120% | 0.0870 | 0.745387 |
| S&P 500 | 0.670854 | 0.670519 | 0.050% | 0.8606 | 0.649465 |
| Brent Oil | 2.418552 | 2.418552 | 0.000% | N/A (identical losses) | 1.785303 |
| Broad US Dollar Index | 0.135488 | 0.132178 | 2.444% | 0.0298 | 0.129760 |

**Key finding:** The Broad US Dollar Index showed the largest relative RMSE reduction from adding GDELT predictors and the only nominally statistically significant paired improvement at the 5% level. Gold and S&P 500 showed very small, non-significant improvements; Brent was unchanged. None of the eight volatility models outperformed its market's best simple benchmark on test RMSE. Only the Gold regression variants achieved positive test R².

### Price direction prediction

| Market | Training-majority benchmark accuracy on test | Baseline accuracy | Extended accuracy | Baseline ROC-AUC | Extended ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Gold | 58.84% | 41.16% | 41.16% | 0.6313 | 0.6475 |
| S&P 500 | 57.48% | 54.70% | 53.42% | 0.5303 | 0.5094 |
| Brent Oil | 49.48% | 49.69% | 49.69% | 0.5129 | 0.5071 |
| Broad US Dollar Index | 47.55% | 52.45% | 50.96% | 0.4345 | 0.4377 |

Classification was also assessed using balanced accuracy, F1 and Brier scores. Gold's AUC improved slightly, but both Gold classifiers predicted NOT_UP at the default threshold on all test rows. Overall, adding GDELT indicators did not consistently improve direction prediction; probability calibration and classification performance require further work.

## Model Explainability

SHAP was applied to the eight final volatility models. Summary bar plots and beeswarm plots describe how individual financial and geopolitical features contribute to the fitted predictions. Historical market volatility and moving-average features were prominent among Extended models.

SHAP values explain model predictions, not causal effects.

The 16 trained pipelines were saved using Joblib, together with feature schemas, results and model metadata. Daily inference loads the saved artifacts instead of automatically retraining the models.

## Automated Prediction and Dashboard

### Daily prediction pipeline

1. Refresh available financial and geopolitical source observations.
2. Clean, integrate and update point-in-time features.
3. Validate model feature schemas and monitor source freshness.
4. Load the saved regression and classification pipelines.
5. Generate eight volatility predictions and eight direction predictions.
6. Save forecasts, prediction history, freshness records and run logs.
7. Synchronize the dashboard through the Python backend/API.

A Windows Task Scheduler trigger is configured for **12:00 noon daily**. The batch launcher runs the Python update script and records logs.

### Dashboard

The dashboard integrates:

- Expected volatility over the next five trading sessions.
- Predicted price direction and estimated probability of increase.
- Baseline versus Extended model comparisons.
- Historical market analysis, evaluated performance and geopolitical insights.
- Source freshness and research-oriented interpretation.

The running dashboard requests updated results through the API every 60 seconds. This is a dashboard polling interval; underlying sources are refreshed through the daily pipeline as data become available.

### Integration testing status

| Test | Reported result |
|---|---|
| Generate 8 volatility predictions | Successful |
| Generate 8 direction predictions | Successful |
| Full pipeline manually triggered via Task Scheduler | Successful |
| Dashboard synchronization | Successful |
| Unattended scheduled noon execution | Configured; not yet verified |

## Project Files and Getting Started

### Main project components

The following names are documented in the final notebook and implementation. Some artifacts are generated by the notebook or daily pipeline and may not be included in a public repository.

| Component | Purpose |
|---|---|
| Final project Jupyter notebook | Data acquisition, cleaning, EDA, PIT dataset, experiments, training and evaluation |
| `Final_Models_PIT/` | Fitted volatility pipelines and associated artifacts |
| `Direction_Models_PIT/` | Fitted direction pipelines, schema and results |
| `config.json` | Runtime model and prediction configuration |
| `daily_update.py` | Daily automation and prediction engine |
| `run_daily_update.bat` | Windows batch launcher for Task Scheduler |
| `Daily_Updates/` | Refreshed source data and update artifacts |
| `Daily_Predictions/` | Saved latest forecasts and prediction history |
| `Automation/Logs/` | Automation and scheduler logs |
| Dashboard package | Python backend/API and frontend interface |
| Project documentation and infographic | Research methodology, system design, evaluation and workflow |

### Technology stack

| Area | Tools |
|---|---|
| Data preparation and large-scale processing | Python, Pandas, NumPy, Polars, CSV, Parquet |
| EDA and statistical analysis | Matplotlib, Seaborn, SciPy |
| Machine learning | Scikit-learn; additional candidate-model libraries in the research notebook |
| Explainability and persistence | SHAP, Joblib |
| Development and integration | Jupyter Notebook, Python scripts, HTTP APIs |
| Automation | Windows Task Scheduler, batch launcher |

### Reproduce the research

1. Download or clone this repository and open a terminal in the project directory.
2. Create an isolated Python environment. Example for Windows PowerShell:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   python -m pip install jupyter pandas numpy polars pyarrow scipy matplotlib seaborn scikit-learn shap joblib requests beautifulsoup4 openpyxl xlrd xgboost lightgbm catboost
   ```

   The command lists core and exploratory notebook dependencies. Use the original experiment's package versions, where recorded, to reproduce saved models and results exactly. Install dashboard requirements from its own package documentation.

3. Obtain a FRED API key from [FRED API](https://fred.stlouisfed.org/docs/api/api_key.html) and configure it privately when needed:

   ```powershell
   $env:FRED_API_KEY = "YOUR_FRED_API_KEY"
   ```

   Never commit an API key, private source credentials or notebook outputs that reveal secrets.

4. Obtain the source files or prepared data from their original providers, respecting each provider's terms. Configure the notebook's data paths to match the local workspace. The original GDELT extract is very large; a full rebuild requires substantial storage, bandwidth and processing time.
5. Start Jupyter and open the final project notebook.

   ```powershell
   jupyter notebook
   ```

6. Run the relevant sections in order, starting with data preparation (or the appropriate prepared-data checkpoint), PIT feature construction, model training, evaluation and artifact saving.

### Run the daily prediction pipeline

After the necessary source data, saved model artifacts, configurations and dependencies have been prepared:

```powershell
python daily_update.py
```

In the complete integrated project, verify that both model families are present and that all 16 outputs are produced. The final integrated dashboard package is needed for the API/frontend. Follow its own launch instructions; the dashboard entry-point command and runtime ports are intentionally not assumed here.

To schedule the pipeline on Windows, configure Task Scheduler to run `run_daily_update.bat` daily at 12:00 noon. Ensure the launcher uses the local project path and correct Python interpreter, and that the scheduled user has access to the FRED API key and required files. Run the task manually first and inspect the logs and prediction timestamps.

For GitHub, keep the notebook, source code, required configuration templates, documentation and lightweight outputs in the repository. Do not commit secrets, large raw archives, restricted datasets or machine-specific paths. Only load Joblib model files from trusted sources.

## Limitations and Future Work

- The final volatility models did not outperform their best simple benchmarks on the held-out test.
- Price-direction estimates and probabilities show limited and inconsistent predictive value.
- Geopolitical events may coincide with other economic influences; association does not establish causation.
- Source delays, revised observations and incomplete publication timestamps limit historical availability reconstruction.
- Future work includes stronger benchmark-relative modeling, probability calibration, threshold analysis, monitoring market regimes, improving source-delivery audits and verifying unattended scheduled runs.

**Disclaimer:** This is an academic research project. Model predictions and geopolitical insights are not investment recommendations, guarantees of future performance, or evidence of causal market effects.

## Project Team

**DEPI — AI & Data Science Track**

| Name | Role |
|---|---|
| Malak Mahmoud EL-sayed | Team Leader |
| Jana Tamer Abdelaziz | Team Member |
| Noureen Hazem Shepl | Team Member |
| Ritaj Hisham EL-Behery | Team Member |
| Ziad Adham EL-Sharkawy | Team Member |
| Abdelrahman Hytham AL-Akkad | Team Member |

Team responsibilities covered data engineering, data analysis and feature engineering, data science, machine learning, AI evaluation, MLOps and dashboard development.

## References

- [Federal Reserve — Measuring Geopolitical Risk](https://www.federalreserve.gov/econres/ifdp/measuring-geopolitical-risk.htm), Caldara & Iacoviello.
- [FRED](https://fred.stlouisfed.org/) and [ALFRED](https://alfred.stlouisfed.org/), Federal Reserve Bank of St. Louis.
- [The GDELT Project — Event Data](https://www.gdeltproject.org/data.html).
- [GoldPrice.com](https://goldprice.com/).
- [Scikit-learn documentation](https://scikit-learn.org/stable/) and [SHAP documentation](https://shap.readthedocs.io/).
- Market Aftershock final project notebook and final system documentation (20 December 2026).
