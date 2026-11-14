# Credit Card Transactions Dashboard (Power BI)

An interactive Power BI report that tracks credit card revenue, transaction volume and outstanding balances by quarter and by U.S. state, built on weekly transaction data and customer profiles loaded from PostgreSQL.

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

Quarterly revenue for Q1 is about **$41.9 M** (see `Analysis Sum of Revenue.csv`).

## Data

| File | Contents |
|---|---|
| `credit_card.csv` | Weekly card records: card category (Blue, Silver, Gold, Platinum), annual fees, activation, acquisition cost, credit limit, revolving balance, transaction amount and count, utilisation, chip/swipe/online use, expense type (travel, entertainment, bills, grocery, fuel, food), interest earned, delinquency |
| `customer (1).csv`, `cust_add.csv` | Customer profiles: age, gender, dependants, education, marital status, state, job, income, car/house ownership, satisfaction score (`cust_add.csv` holds additional customers) |
| `Credit_Card_Report1.pbix` | The Power BI report |

The CSVs (about 10,100 weekly card records) are loaded into PostgreSQL tables (`public.cc_detail1`, `public.cust_detail1`) that Power BI reads; the report adds a **Revenue** measure on the card data.

## Open it

1. Install [Power BI Desktop](https://powerbi.microsoft.com/desktop/) (Windows).
2. Open `Credit_Card_Report1.pbix`.
3. To refresh from your own database, load the CSVs into PostgreSQL and update the data source under **Transform data → Data source settings**.

## Questions it answers

- Which quarters and states generate the most revenue?
- How do transaction volume and revenue move together through the year?
- Where is outstanding (revolving) balance concentrated?

## Author

**Sumit Dendage** · [GitHub](https://github.com/SumitDendage) · [LinkedIn](https://www.linkedin.com/in/sumit-dendage-636a50201) · [Medium](https://dendagesumitbalkrishna123.medium.com)
