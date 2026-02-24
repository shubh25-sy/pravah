import os
import pickle
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, cast

import numpy as np
import pandas as pd
import shap
import xgboost as xgb  # Required for pickle to load XGBoost models
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pravah-backend")

app = FastAPI(title="Navi Mumbai House Price Predictor")

# Configuration and Path Management
BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "model.pkl"
LE_PATH = MODELS_DIR / "label_encoder.pkl"

# Enable CORS - Robust configuration
# For production, replace "*" with specific frontend domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared State
model_instance: Optional[Any] = None
le_instance: Optional[Any] = None
explainer_instance: Optional[Any] = None

def load_ml_components():
    global model_instance, le_instance, explainer_instance
    try:
        if not MODEL_PATH.exists() or not LE_PATH.exists():
            logger.warning(f"Model files not found at {MODELS_DIR}. Please run train.py first.")
            return

        with open(MODEL_PATH, "rb") as f:
            model_instance = pickle.load(f)
        with open(LE_PATH, "rb") as f:
            le_instance = pickle.load(f)
        
        # Initialize SHAP explainer
        if model_instance is not None:
            # check_additivity=False handles minor float precision issues in TreeExplainer
            explainer_instance = shap.TreeExplainer(model_instance)
        
        logger.info("ML components (XGBoost, LabelEncoder, SHAP) loaded successfully.")
    except Exception as e:
        logger.error(f"Critical error loading ML components: {e}")

# Initial load
load_ml_components()

class PropertyDetails(BaseModel):
    location: str
    area_sqft: float
    bhk: int
    bathrooms: float
    floor: int
    total_floors: int
    age_of_property: float
    parking: bool
    lift: bool

@app.get("/")
async def read_root():
    return {"message": "Navi Mumbai Real Estate Intelligence API is live."}

@app.get("/health")
async def health_check():
    return {
        "status": "healthy" if model_instance else "degraded", 
        "model_loaded": model_instance is not None,
        "explainer_loaded": explainer_instance is not None,
        "environment": os.getenv("NODE_ENV", "development")
    }

@app.get("/locations")
async def get_locations():
    if le_instance is not None:
        try:
            return {"locations": sorted(le_instance.classes_.tolist())}
        except Exception as e:
            logger.error(f"Error extracting locations: {e}")
            return {"locations": []}
    return {"locations": []}

@app.post("/predict")
async def predict(details: PropertyDetails):
    # Use local references for thread safety
    m = model_instance
    l = le_instance
    e = explainer_instance

    if m is None or l is None:
        raise HTTPException(
            status_code=503, 
            detail="Machine Learning model is not loaded on the server."
        )
    
    try:
        # Validate and Encode location
        valid_locations = cast(Any, l).classes_
        if details.location not in valid_locations:
            raise HTTPException(
                status_code=400,
                detail=f"Location '{details.location}' is not supported. Please choose from the provided list."
            )
        
        location_encoded = int(cast(Any, l).transform([details.location])[0])
        
        # Feature names mapping (Must match training order in train.py exactly)
        feature_names = [
            'Location_Encoded', 'Area_sqft', 'BHK', 'Bathrooms', 
            'Floor', 'Total_Floors', 'Age_of_Property', 'Parking', 'Lift'
        ]
        
        # Mapping for human-readable output
        friendly_names = {
            'Location_Encoded': 'Location',
            'Area_sqft': 'Area',
            'BHK': 'Configuration',
            'Age_of_Property': 'Property Age',
            'Total_Floors': 'Building Height'
        }
        
        # Prepare feature vector
        features_df = pd.DataFrame([[
            location_encoded,
            details.area_sqft,
            details.bhk,
            details.bathrooms,
            details.floor,
            details.total_floors,
            details.age_of_property,
            1 if details.parking else 0,
            1 if details.lift else 0
        ]], columns=feature_names)
        
        # Predict (model predicts log(price_per_sqft + 1))
        assert m is not None  # Help type checker
        pred_raw = m.predict(features_df)
        log_price_per_sqft = float(pred_raw[0])
        price_per_sqft = np.expm1(log_price_per_sqft)
        
        total_predicted_price = price_per_sqft * details.area_sqft
        
        # SHAP calculation for drivers
        final_drivers = []
        if e is not None:
            try:
                # Get SHAP values for the single sample
                raw_shap = e.shap_values(features_df)
                
                # SHAP can return a list for multi-output or just an array for regression
                if isinstance(raw_shap, list):
                    shap_matrix = raw_shap[0]
                else:
                    shap_matrix = raw_shap
                
                # Check if it's a 2D matrix (samples x features)
                if len(shap_matrix.shape) == 2:
                    shap_vals = shap_matrix[0]
                else:
                    shap_vals = shap_matrix
                
                # Identify top impactful features
                importances = []
                for i, name in enumerate(feature_names):
                    val = float(shap_vals[i])
                    importances.append({
                        "feature": friendly_names.get(name, name.replace('_', ' ')),
                        "impact": "Positive" if val > 0 else "Negative",
                        "abs_val": abs(val)
                    })
                
                # Sort by absolute impact strength
                importances.sort(key=lambda x: x['abs_val'], reverse=True)
                
                # Take top 3
                selected = importances[:3]
                final_drivers = [{"feature": d['feature'], "impact": d['impact']} for d in selected]
            except Exception as shap_err:
                logger.warning(f"SHAP explanation failed: {shap_err}")
                final_drivers = [{"feature": "Market Trend", "impact": "Neutral"}]

        # PRD requirement: MdAPE <= 8% margin
        confidence_margin = 0.08
        low_bound = total_predicted_price * (1 - confidence_margin)
        high_bound = total_predicted_price * (1 + confidence_margin)
        
        return {
            "predicted_price": int(round(total_predicted_price)),
            "price_range": {
                "low": int(round(low_bound)),
                "high": int(round(high_bound))
            },
            "price_per_sqft": int(round(price_per_sqft)),
            "currency": "INR",
            "drivers": final_drivers
        }
        
    except HTTPException:
        raise
    except Exception as err:
        logger.error(f"Prediction Pipeline Error: {err}")
        raise HTTPException(status_code=500, detail="Internal prediction pipeline failure.")

# --- Serve Frontend Static Export ---
# In production (Render), the frontend is built to ../frontend/out
# This must be mounted AFTER all API routes so they take priority
FRONTEND_DIR = BASE_DIR.parent / "frontend" / "out"

if FRONTEND_DIR.exists():
    from fastapi.staticfiles import StaticFiles
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
    logger.info(f"Serving frontend from {FRONTEND_DIR}")
else:
    logger.info("Frontend build not found — running API-only mode (run 'npm run build' in frontend/)")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
