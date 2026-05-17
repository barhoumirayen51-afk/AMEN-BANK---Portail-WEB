from typing import Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from services.auth_service import AuthService

admin_router = APIRouter(prefix="/admin", tags=["admin"])
auth_service = AuthService()


def _require_admin(authorization: str) -> None:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token d'authentification manquant.")
    token = authorization[7:]
    if not auth_service.is_admin(token):
        raise HTTPException(status_code=403, detail="Accès réservé aux administrateurs.")


class CreateUserRequest(BaseModel):
    fullName: str
    email: str
    password: str
    jobRole: str
    address: Optional[str] = ""
    phoneNumber: Optional[str] = ""


@admin_router.get("/users")
def list_users(authorization: str = Header(default="")) -> dict:
    _require_admin(authorization)
    users = auth_service.get_all_users()
    return {"users": users}


@admin_router.post("/users", status_code=201)
def create_user(
    payload: CreateUserRequest,
    authorization: str = Header(default=""),
) -> dict:
    _require_admin(authorization)
    try:
        user = auth_service.create_user(
            payload.fullName,
            payload.email,
            payload.password,
            payload.jobRole,
            payload.address or "",
            payload.phoneNumber or "",
        )
        return {"user": user}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@admin_router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    authorization: str = Header(default=""),
) -> dict:
    _require_admin(authorization)
    deleted = auth_service.delete_user(user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")
    return {"status": "deleted"}
