# Credit Card Transactions Dashboard (Power BI)

An interactive Power BI report that tracks credit card revenue, transaction volume and outstanding balances by quarter and by U.S. state, built on weekly transaction data and customer profiles loaded from PostgreSQL.

<!-- live:start -->
[![Live demo](https://img.shields.io/badge/Live%20demo-sumitdendage--projects.netlify.app%2Fcredit--card--dashboard-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://sumitdendage-projects.netlify.app/credit-card-dashboard/)

**Live demo: [sumitdendage-projects.netlify.app/credit-card-dashboard](https://sumitdendage-projects.netlify.app/credit-card-dashboard/)**

[![Screenshot of the live site](docs/screenshot.jpg)](https://sumitdendage-projects.netlify.app/credit-card-dashboard/)
<!-- live:end -->

![Power BI](https://img.shields.io/badge/Power%20BI-report-F2C811?logo=powerbi&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-source-4169E1?logo=postgresql&logoColor=white)
![Excel/CSV](https://img.shields.io/badge/Data-CSV-217346?logo=microsoftexcel&logoColor=white)

## Report

| Visual | Shows |
|---|---|
| KPI cards | Total revenue, total transaction amount, total revolving balance |
| Combo chart | Revenue and transaction count by quarter |
| Pie and treemap | Share of revenue and transaction amount by quarter |
| Filled map | Revenue and revolving balance by customer state |
| Bar chart | Revenue per quarter |
| Slicer | Filter every visual by quarter |

Revenue in the data (annual fees + transaction amount + interest earned) is **$55.3 M** for 2023: Q1 $13.96 M, Q2 $13.82 M, Q3 $14.24 M, Q4 $13.30 M.

> **Data check:** `Analysis Sum of Revenue.csv`, exported from the report, gives Q1 revenue of $41.89 M. That is exactly three times the Q1 total in `credit_card.csv`, so the PostgreSQL table behind the report most likely holds each Q1 row three times (for example, the CSV was imported more than once). Check `public.cc_detail1` for duplicate `Client_Num` + `Week_Num` rows before relying on the report's totals.

## Data

| File | Contents |
|---|---|
| `credit_card.csv` | Weekly card records: card category (Blue, Silver, Gold, Platinum), annual fees, activation, acquisition cost, credit limit, revolving balance, transaction amount and count, utilisation, chip/swipe/online use, expense type (travel, entertainment, bills, grocery, fuel, food), interest earned, delinquency |
| `customer (1).csv`, `cust_add.csv` | Customer profiles: age, gender, dependants, education, marital status, state, job, income, car/house ownership, satisfaction score (`cust_add.csv` holds additional customers) |
| `Credit_Card_Report1.pbix` | The Power BI report |
| `docs/`, `scripts/` | Web dashboard and the script that builds its data file |

The CSVs (about 10,100 weekly card records) are loaded into PostgreSQL tables (`public.cc_detail1`, `public.cust_detail1`) that Power BI reads; the report adds a **Revenue** measure on the card data.

## Web dashboard

[`docs/`](docs/) holds a browser version of the report that anyone can open without Power BI. It is built from the same CSVs.

- KPI tiles: revenue, transaction amount, interest earned, number of transactions, revolving balance and 30-day activation rate
- Weekly revenue line, and revenue by expense type, state (top 10), card category, transaction method, customer job and age group
- Filters for quarter, card category and gender; every chart has a table view

`scripts/build_dashboard_data.py` joins the card and customer files and writes `docs/data.json`; the page (`docs/index.html`, `docs/app.js`, Chart.js) aggregates it in the browser. After changing the CSVs, run `python scripts/build_dashboard_data.py` (needs pandas).

## Deployment

Live at https://sumitdendage-projects.netlify.app/credit-card-dashboard/, hosted on Netlify together with my other project demos.

The site is static files in [`docs/`](docs/) with no build step, so any static host can serve it: `netlify.toml` already points Netlify at `docs/`, and GitHub Pages works with *Settings → Pages → Deploy from a branch → `main` / `/docs`*.

## Open the Power BI report

1. Install [Power BI Desktop](https://powerbi.microsoft.com/desktop/) (Windows).
2. Open `Credit_Card_Report1.pbix`.
3. To refresh from your own database, load the CSVs into PostgreSQL and update the data source under **Transform data → Data source settings**.

## Questions it answers

- Which quarters and states generate the most revenue?
- How do transaction volume and revenue move together through the year?
- Where is outstanding (revolving) balance concentrated?

## Author

**Sumit Dendage** · [GitHub](https://github.com/SumitDendage) · [LinkedIn](https://www.linkedin.com/in/sumit-dendage-636a50201) · [Medium](https://dendagesumitbalkrishna123.medium.com)
