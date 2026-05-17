import os
import pandas as pd
from fastapi import APIRouter, Header, HTTPException

previsions_router = APIRouter(prefix="/previsions", tags=["previsions"])

CSV_DIR = os.path.join(os.getcwd(), "forecasts_output")


def _locate(filename: str) -> str:
    """Return the absolute path for filename, searching common CWD variants."""
    candidates = [
        os.path.join(CSV_DIR, filename),
        os.path.join(os.getcwd(), "backend", "forecasts_output", filename),
        os.path.join(os.path.dirname(__file__), "..", "forecasts_output", filename),
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    raise HTTPException(
        status_code=404,
        detail=f"Fichier {filename} introuvable dans forecasts_output/.",
    )


def _require_auth(authorization: str) -> None:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token d'authentification manquant.")


@previsions_router.get("/comptes")
def get_previsions_comptes(authorization: str = Header(default="")):
    _require_auth(authorization)
    path = _locate("previsions_comptes_2026.csv")
    try:
        df = pd.read_csv(path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de lecture CSV : {e}")

    records = []
    for _, row in df.iterrows():
        records.append({
            "periode":  str(row.get("periode", "")),
            "valeur":   float(row.get("valeur", 0)),
            "type":     str(row.get("type", "")),
            "annee":    int(row.get("annee", 0)),
            "mois":     int(row.get("mois", 0)),
            "mois_nom": str(row.get("mois_nom", "")),
        })
    return records


@previsions_router.get("/validation-2025")
def get_validation_2025(authorization: str = Header(default="")):
    _require_auth(authorization)
    # Predicted 2025 data
    pred_path = _locate("xgboost_comptes_2026_2027.csv")
    actual_path = _locate("previsions_comptes_2026.csv")
    
    try:
        df_pred = pd.read_csv(pred_path)
        df_actual = pd.read_csv(actual_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de lecture CSV : {e}")

    # Filter for 2025
    df_pred_2025 = df_pred[df_pred['annee'] == 2025].copy()
    df_actual_2025 = df_actual[(df_actual['annee'] == 2025) & (df_actual['type'] == 'Historique')].copy()

    # Merge or align
    combined = []
    # Map actuals for easy lookup
    actual_map = {row['mois']: row['valeur'] for _, row in df_actual_2025.iterrows()}
    
    for _, row in df_pred_2025.iterrows():
        mois = int(row['mois'])
        combined.append({
            "mois_nom": str(row['mois_nom']),
            "predicted": float(row['prevision']),
            "reel": float(actual_map.get(mois, 0)),
            "mois": mois
        })
    
    return sorted(combined, key=lambda x: x['mois'])


@previsions_router.get("/metrics")
def get_previsions_metrics(authorization: str = Header(default="")):
    _require_auth(authorization)
    return {
        "prevision_moyenne": 126,
        "prevision_pic": 150,
        "prevision_creux": 89,
        "mois_pic": "Décembre 2026",
        "mois_creux": "Août 2026",
        "croissance_vs_2025": "+3%",
    }
