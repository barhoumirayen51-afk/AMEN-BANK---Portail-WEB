import os
import pandas as pd
from fastapi import APIRouter, Header, HTTPException
from typing import Optional

ml_router = APIRouter(prefix="/ml", tags=["ml"])

CSV_DIR = os.path.join(os.getcwd(), "forecasts_output")

def read_csv_safe(filename: str):
    path = os.path.join(CSV_DIR, filename)
    if not os.path.exists(path):
        # Try one level up if not found (for different CWD scenarios)
        path = os.path.join(os.getcwd(), "backend", "forecasts_output", filename)
        # Try current directory directly (from the user's ls output earlier)
        if not os.path.exists(path):
            path = os.path.join(os.getcwd(), filename)
            if not os.path.exists(path):
                raise HTTPException(status_code=404, detail=f"Fichier {filename} introuvable.")
    
    try:
        df = pd.read_csv(path)
        return df
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de lecture CSV: {str(e)}")

@ml_router.get("/previsions")
def get_ml_previsions(authorization: str = Header(default="")):
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    df = read_csv_safe("previsions_comptes_2026.csv")
    return df.to_dict(orient="records")

@ml_router.get("/segmentation")
def get_ml_segmentation(authorization: str = Header(default="")):
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    # client_segmentation_results.csv is too large (10000 rows) to send all at once if we only need distribution.
    # The requirement says "Read client_segmentation_results.csv", Return {distribution: [...], profils: [...]}
    # The distribution can be aggregated from client_segmentation_results, and profils from profils_segments.csv.
    # Alternatively, profils_segments.csv has everything needed except maybe if they wanted exact.
    # Let's read profils_segments.csv for profils, and calculate distribution from client_segmentation_results.
    df_clients = read_csv_safe("client_segmentation_results.csv")
    df_profils = read_csv_safe("profils_segments.csv")
    
    # Distribution
    dist = df_clients['segment'].value_counts().reset_index()
    dist.columns = ['segment', 'nb_clients']
    total_clients = dist['nb_clients'].sum()
    dist['pct'] = (dist['nb_clients'] / total_clients * 100).round(1)
    
    return {
        "distribution": dist.to_dict(orient="records"),
        "profils": df_profils.to_dict(orient="records")
    }

@ml_router.get("/recommandations")
def get_ml_recommandations(authorization: str = Header(default="")):
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    df = read_csv_safe("recommandations_segments.csv")
    # Group by segment
    grouped = []
    for segment, group in df.groupby('segment'):
        row = group.iloc[0]
        actions = group['action'].dropna().tolist()
        grouped.append({
            "segment": segment,
            "nb_clients": int(row['nb_clients']),
            "pct_clients": float(row['pct_clients']),
            "priorite": str(row['priorite']),
            "risque": str(row['risque']),
            "description": str(row['description']),
            "actions": actions
        })
    return grouped

@ml_router.get("/metrics")
def get_ml_metrics(authorization: str = Header(default="")):
    if not authorization:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    return {
        "xgboost": {
            "r2": 0.9694,
            "mae": 2.58,
            "rmse": 3.53,
            "train_period": "Jan 2015 → Déc 2024",
            "test_period": "Jan 2025 → Déc 2025",
            "forecast_period": "Jan 2026 → Déc 2026"
        },
        "kmeans": {
            "k": 4,
            "silhouette": 0.1695,
            "n_clients": 10000,
            "algorithm": "K-Means Clustering"
        }
    }
