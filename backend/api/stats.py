from fastapi import APIRouter, Header, HTTPException
from typing import Optional, List
from services.stats_service import StatsService
from services.auth_service import AuthService

stats_router = APIRouter(prefix="/stats", tags=["stats"])
stats_service = StatsService()
auth_service = AuthService()

def _require_auth(authorization: str) -> None:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token d'authentification manquant.")
    token = authorization[7:]
    user = auth_service.get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Session invalide ou expirée.")

@stats_router.get("/summary")
def get_summary(authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.get_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/evolution")
def get_evolution(authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.get_evolution()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/agencies/all")
def get_all_agencies(authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.get_all_agencies()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/agency")
def search_agency_query(name: str = "", authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.search_agencies(name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/agency/{agency_id}")
def get_agency_details(agency_id: int, authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        details = stats_service.get_agency_details(agency_id)
        if not details:
            raise HTTPException(status_code=404, detail="Agence non trouvée")
        return details
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/agences/summary")
def get_agences_summary(authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.get_agencies_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/clients")
def get_clients(page: int = 1, limit: int = 20, segment: str = "", authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        return stats_service.get_clients_paged(page, limit, segment_filter=segment)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")

@stats_router.get("/client/{client_id}")
def get_client_details(client_id: str, authorization: str = Header(default="")):
    _require_auth(authorization)
    try:
        details = stats_service.get_client_details(client_id)
        if not details:
            raise HTTPException(status_code=404, detail="Client non trouvé")
        return details
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur DWH : {str(e)}")
