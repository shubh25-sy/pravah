# Navi Mumbai House Price Predictor

An AI-powered residential real-estate valuation platform for the Navi Mumbai market. Built with FastAPI (Python) for the machine learning backend and Next.js (TypeScript) for the premium frontend.

## Tech Stack
- **Backend**: FastAPI, XGBoost, Scikit-learn, Pandas
- **Frontend**: Next.js 15+, Framer Motion, Lucide React
- **Deployment**: Render (Backend), Vercel (Frontend)

## 🚀 Getting Started

### Backend Setup
1. Navigate to `backend`
2. Install dependencies: `pip install -r requirements.txt`
3. Train the model (if not already done): `python train.py`
4. Run server: `uvicorn main:app --reload`

### Frontend Setup
1. Navigate to `frontend`
2. Install dependencies: `npm install`
3. Set environment variable: `NEXT_PUBLIC_API_URL=http://localhost:8000`
4. Run development server: `npm run dev`

## 🌍 Deployment

### Backend (Render)
1. Connect your GitHub repository to Render.
2. Select **Web Service**.
3. Set **Build Command**: `pip install -r backend/requirements.txt && python backend/train.py`
4. Set **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
5. Add **Runtime.txt**: `python-3.10.12`

### Frontend (Vercel)
1. Push your code to GitHub.
2. Connect the repository to Vercel.
3. Set the **Root Directory** to `frontend`.
4. Add **Environment Variable**: `NEXT_PUBLIC_API_URL` (points to your Render backend URL).

## 📊 Model Details
- **Architecture**: Gradient Boosting Regressor (XGBoost)
- **Features**: Location, Area, BHK, Bathrooms, Floor, Age, Parking, Lift.
- **Accuracy**: Currently achieving ~18% MAPE (can be improved with more data).
- **Explainability**: Integrated SHAP-based feature importance logic.

## 📝 License
Proprietary for Naval Mumbai Real Estate Analytics.
