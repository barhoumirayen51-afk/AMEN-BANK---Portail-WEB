import os
import pandas as pd
from fastapi import APIRouter, Header, HTTPException
from services.stats_service import StatsService

_stats_service = StatsService()

clients_ml_router = APIRouter(prefix="/clients", tags=["clients-ml"])

CSV_DIR = os.path.join(os.getcwd(), "forecasts_output")


def _read_csv_safe(filename: str) -> pd.DataFrame:
    paths = [
        os.path.join(CSV_DIR, filename),
        os.path.join(os.getcwd(), "backend", "forecasts_output", filename),
        os.path.join(os.path.dirname(__file__), "..", "forecasts_output", filename),
    ]
    for path in paths:
        if os.path.exists(path):
            try:
                return pd.read_csv(path)
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Erreur de lecture CSV : {str(e)}")
    raise HTTPException(status_code=404, detail=f"Fichier {filename} introuvable.")


def _try_read_csv(filename: str) -> pd.DataFrame | None:
    """Like _read_csv_safe but returns None instead of raising when file is missing."""
    paths = [
        os.path.join(CSV_DIR, filename),
        os.path.join(os.getcwd(), "backend", "forecasts_output", filename),
        os.path.join(os.path.dirname(__file__), "..", "forecasts_output", filename),
    ]
    for path in paths:
        if os.path.exists(path):
            try:
                return pd.read_csv(path)
            except Exception:
                return None
    return None


def _require_auth(authorization: str) -> None:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token d'authentification manquant.")


@clients_ml_router.get("/segments")
def get_client_segments(authorization: str = Header(default="")):
    """Return all 4 segment profiles from profils_segments.csv."""
    _require_auth(authorization)
    df = _read_csv_safe("profils_segments.csv")
    records = []
    for _, row in df.iterrows():
        records.append({
            "segment": str(row.get("segment", "")),
            "nb_clients": int(row.get("nb_clients", 0)),
            "pct_clients": float(row.get("pct_clients", 0)),
            "revenu": float(row.get("revenu", 0)),
            "score_digital": float(row.get("score_digital", 0)),
            "nb_produits": float(row.get("nb_produits", 0)),
            "montant_transactions": float(row.get("montant_transactions", 0)),
            "montant_credits": float(row.get("montant_credits", 0)),
            "solde_moyen": float(row.get("solde_moyen", 0)),
        })
    return records


@clients_ml_router.get("/recommandations/{segment}")
def get_client_recommandations(segment: str, authorization: str = Header(default="")):
    """Return actions for a specific segment from recommandations_segments.csv."""
    _require_auth(authorization)
    df = _read_csv_safe("recommandations_segments.csv")
    filtered = df[df["segment"] == segment]
    if filtered.empty:
        raise HTTPException(status_code=404, detail=f"Segment '{segment}' non trouvé.")
    row = filtered.iloc[0]
    actions = filtered["action"].dropna().tolist()
    return {
        "segment": segment,
        "nb_clients": int(row.get("nb_clients", 0)),
        "pct_clients": float(row.get("pct_clients", 0)),
        "priorite": str(row.get("priorite", "")),
        "risque": str(row.get("risque", "")),
        "description": str(row.get("description", "")),
        "actions": actions,
    }


@clients_ml_router.get("/segment/{customer_id}")
def get_client_segment_profile(customer_id: str, authorization: str = Header(default="")):
    """Return ML segment profile for a specific customer from client_segmentation_results.csv.
    Returns null body (204) when the CSV is absent or the customer is not found."""
    _require_auth(authorization)

    df = _try_read_csv("client_segmentation_results.csv")
    if df is None:
        # File not available yet — frontend should handle gracefully
        return None

    mask = df["customer_id"].astype(str) == str(customer_id)
    filtered = df[mask]
    if filtered.empty:
        return None

    row = filtered.iloc[0]

    def _safe_float(val):
        try:
            return float(val) if pd.notna(val) else 0.0
        except (ValueError, TypeError):
            return 0.0

    def _safe_int(val):
        try:
            return int(val) if pd.notna(val) else 0
        except (ValueError, TypeError):
            return 0

    return {
        "customer_id": str(row.get("customer_id", "")),
        "cluster": _safe_int(row.get("cluster")),
        "segment": str(row.get("segment", "")),
        "revenu": _safe_float(row.get("revenu")),
        "score_digital": _safe_float(row.get("score_digital")),
        "nb_produits": _safe_int(row.get("nb_produits")),
        "montant_transactions": _safe_float(row.get("montant_transactions")),
        "montant_credits": _safe_float(row.get("montant_credits")),
        "solde_moyen": _safe_float(row.get("solde_moyen")),
        "nb_comptes": _safe_int(row.get("nb_comptes")),
        "nb_transactions": _safe_int(row.get("nb_transactions")),
    }


@clients_ml_router.get("/list")
def get_clients_list(
    segment: str = "",
    page: int = 1,
    limit: int = 10,
    authorization: str = Header(default=""),
):
    """Paginated client list.

    Without segment: delegates to DWH pagination (same as /stats/clients).
    With segment: reads customer_ids from client_segmentation_results.csv,
    paginates the CSV slice, then queries DWH for just those IDs.
    """
    _require_auth(authorization)

    if not segment:
        return _stats_service.get_clients_paged(page, limit)

    # ── CSV-based segment filter ──────────────────────────────────────────
    df = _try_read_csv("client_segmentation_results.csv")
    if df is None:
        return {"clients": [], "total": 0, "page": page, "pages": 0}

    seg_ids: list[str] = (
        df[df["segment"] == segment]["customer_id"]
        .astype(str)
        .tolist()
    )
    total = len(seg_ids)
    pages = max(1, (total + limit - 1) // limit) if total > 0 else 0

    offset = (page - 1) * limit
    page_ids = seg_ids[offset: offset + limit]

    clients = _stats_service.get_clients_by_ids(page_ids, ml_segment=segment)

    return {"clients": clients, "total": total, "page": page, "pages": pages}
