import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import mean_absolute_percentage_error
import pickle
import os
import re

def clean_currency(x):
    if isinstance(x, str):
        x = x.replace('INR', '').replace('₹', '').replace(',', '').strip()
    try:
        return float(x)
    except:
        return np.nan

def clean_location(x):
    if pd.isna(x) or str(x).strip() == '':
        return 'Unknown'
    return str(x).strip().capitalize()

def clean_bhk(x):
    if pd.isna(x):
        return np.nan
    res = re.findall(r'\d+', str(x))
    return int(res[0]) if res else np.nan

def clean_floor(x):
    if pd.isna(x):
        return np.nan
    if 'ground' in str(x).lower():
        return 0
    try:
        return float(x)
    except:
        return np.nan

def clean_yes_no(x):
    if pd.isna(x):
        return 0 # Default to No
    val = str(x).strip().lower()
    return 1 if val == 'yes' else 0

def load_and_preprocess(filepath):
    df = pd.read_csv(filepath)
    
    # Preprocessing
    df['Actual_Price'] = df['Actual_Price'].apply(clean_currency)
    df['Location'] = df['Location'].apply(clean_location)
    df['BHK'] = df['BHK'].apply(clean_bhk)
    df['Area_sqft'] = pd.to_numeric(df['Area_sqft'], errors='coerce')
    df['Floor'] = df['Floor'].apply(clean_floor)
    df['Total_Floors'] = pd.to_numeric(df['Total_Floors'], errors='coerce')
    df['Age_of_Property'] = pd.to_numeric(df['Age_of_Property'], errors='coerce')
    df['Parking'] = df['Parking'].apply(clean_yes_no)
    df['Lift'] = df['Lift'].apply(clean_yes_no)
    
    # Drop rows with negative price or area (data errors)
    df = df[(df['Actual_Price'] > 0) & (df['Area_sqft'] > 100)].copy()
    
    # Handle missing values
    df['BHK'] = df['BHK'].fillna(df['BHK'].median())
    df['Bathrooms'] = df['Bathrooms'].fillna(df.groupby('BHK')['Bathrooms'].transform('median'))
    df['Bathrooms'] = df['Bathrooms'].fillna(df['Bathrooms'].median())
    df['Floor'] = df['Floor'].fillna(df['Floor'].median())
    df['Total_Floors'] = df['Total_Floors'].fillna(df['Total_Floors'].median())
    df['Age_of_Property'] = df['Age_of_Property'].fillna(df['Age_of_Property'].median())
    
    # Feature Engineering: Price per sqft (Target according to PRD)
    df['price_per_sqft'] = df['Actual_Price'] / df['Area_sqft']
    
    # Drop Unknown locations if they are too few, or keep them
    df = df[df['Location'] != 'Unknown'].copy()
    
    return df

def train_model(data_path, model_dir):
    df = load_and_preprocess(data_path)
    
    # Prepare Features
    # Filter only nodes mentioned in PRD
    valid_nodes = ['Vashi', 'Kharghar', 'Belapur', 'Panvel', 'Airoli', 'Ghansoli', 'Nerul', 'Seawoods', 'CBD Belapur', 'Ulwe', 'Sanpada', 'Kopar khairane']
    df = df[df['Location'].str.lower().isin([n.lower() for n in valid_nodes])].copy()
    df['Location'] = df['Location'].apply(lambda x: next((n for n in valid_nodes if n.lower() == x.lower()), x))
    
    le = LabelEncoder()
    df['Location_Encoded'] = le.fit_transform(df['Location'])
    
    features = ['Location_Encoded', 'Area_sqft', 'BHK', 'Bathrooms', 'Floor', 'Total_Floors', 'Age_of_Property', 'Parking', 'Lift']
    X = df[features]
    
    # Target: Log of price per sqft
    y = np.log1p(df['price_per_sqft'])
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = xgb.XGBRegressor(
        n_estimators=1000,
        learning_rate=0.05,
        max_depth=6,
        subsample=0.8,
        colsample_bytree=0.8,
        n_jobs=-1
    )
    
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)
    
    # Evaluate
    y_pred_log = model.predict(X_test)
    y_pred = np.expm1(y_pred_log)
    y_test_real = np.expm1(y_test)
    
    mape = mean_absolute_percentage_error(y_test_real, y_pred)
    print(mape)
    
    # Save model and artifacts
    os.makedirs(model_dir, exist_ok=True)
    with open(os.path.join(model_dir, 'model.pkl'), 'wb') as f:
        pickle.dump(model, f)
    with open(os.path.join(model_dir, 'label_encoder.pkl'), 'wb') as f:
        pickle.dump(le, f)
    
    print(f"Model trained with MAPE: {mape:.4f}")
    return mape

if __name__ == "__main__":
    data_file = os.path.join("data", "navi_mumbai_real_estate_uncleaned_2500.csv")
    model_output = os.path.join("backend", "models")
    train_model(data_file, model_output)
