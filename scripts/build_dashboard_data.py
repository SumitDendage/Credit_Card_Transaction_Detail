"""Build docs/data.json for the web dashboard from the CSV files.

    python scripts/build_dashboard_data.py

One record per card-week from credit_card.csv joined to the customer profile in
"customer (1).csv". Revenue = Annual_Fees + Total_Trans_Amt + Interest_Earned.
Categorical columns are stored as indexes into a list of labels to keep the
file small; the dashboard aggregates in the browser.
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent


def main():
    cards = pd.read_csv(ROOT / 'credit_card.csv', encoding='utf-8-sig')
    customers = pd.read_csv(ROOT / 'customer (1).csv', encoding='utf-8-sig')
    df = cards.merge(customers, on='Client_Num', how='left', validate='one_to_one')
    df['Revenue'] = df['Annual_Fees'] + df['Total_Trans_Amt'] + df['Interest_Earned']
    df['Week'] = df['Week_Num'].str.replace('Week-', '').astype(int)
    df['Use Chip'] = df['Use Chip'].str.strip()
    df['Age_Group'] = pd.cut(df['Customer_Age'], [0, 29, 39, 49, 59, 200], labels=['20-29', '30-39', '40-49', '50-59', '60+']).astype(str)
    df['Income_Group'] = pd.cut(df['Income'], [-1, 34999, 69999, 10**9], labels=['Low (< $35K)', 'Medium ($35K-70K)', 'High ($70K+)']).astype(str)

    categorical = {
        'qtr': 'Qtr', 'card': 'Card_Category', 'exp': 'Exp Type', 'method': 'Use Chip', 'state': 'state_cd',
        'job': 'Customer_Job', 'gender': 'Gender', 'age': 'Age_Group', 'income': 'Income_Group', 'education': 'Education_Level',
    }
    numeric = {
        'week': ('Week', 0), 'revenue': ('Revenue', 2), 'amount': ('Total_Trans_Amt', 0), 'interest': ('Interest_Earned', 2),
        'fees': ('Annual_Fees', 0), 'count': ('Total_Trans_Vol', 0), 'revolving': ('Total_Revolving_Bal', 0),
        'activated': ('Activation_30_Days', 0), 'delinquent': ('Delinquent_Acc', 0), 'satisfaction': ('Cust_Satisfaction_Score', 0),
    }
    out = {'source': 'credit_card.csv joined with customer (1).csv; built by scripts/build_dashboard_data.py', 'rows': len(df), 'labels': {}, 'columns': {}}
    for key, col in categorical.items():
        labels = sorted(df[col].fillna('Unknown').unique().tolist())
        index = {v: i for i, v in enumerate(labels)}
        out['labels'][key] = labels
        out['columns'][key] = [index[v] for v in df[col].fillna('Unknown')]
    for key, (col, digits) in numeric.items():
        values = df[col].round(digits)
        out['columns'][key] = [int(v) for v in values] if digits == 0 else [float(v) for v in values]
    path = ROOT / 'docs' / 'data.json'
    path.write_text(json.dumps(out, separators=(',', ':')))
    print(f'wrote {path} ({path.stat().st_size // 1024} KB, {len(df)} rows)')
    print('revenue by quarter:', df.groupby('Qtr')['Revenue'].sum().round(2).to_dict())


if __name__ == '__main__':
    main()
