from typing import Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from services.auth_service import AuthService

auth_router = APIRouter(prefix="/auth", tags=["auth"])
auth_service = AuthService()


class LoginRequest(BaseModel):
    email: str
    password: str


class SignupRequest(BaseModel):
    fullName: str
    email: str
    password: str
    jobRole: Optional[str] = "Consultant"
    address: Optional[str] = ""
    phoneNumber: Optional[str] = ""


class AuthResponse(BaseModel):
    token: str
    user: dict


@auth_router.post("/signup", response_model=AuthResponse)
def signup(payload: SignupRequest) -> AuthResponse:
    try:
        result = auth_service.signup(
            payload.fullName, payload.email, payload.password,
            payload.jobRole or "Consultant",
            payload.address or "", payload.phoneNumber or "",
        )
        return AuthResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@auth_router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    try:
        result = auth_service.login(payload.email, payload.password)
        return AuthResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@auth_router.get("/me")
def me(authorization: str = Header(default="")) -> dict:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header.")
    token = authorization[7:]
    user = auth_service.get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session.")
    return {"user": user}


@auth_router.get("/users")
def get_users(authorization: str = Header(default="")) -> list:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")
    token = authorization[7:]
    if not auth_service.is_admin(token):
        raise HTTPException(status_code=403, detail="Forbidden: Admin access required")
    return auth_service.get_all_users()


@auth_router.delete("/users/{user_id}")
def delete_user(user_id: int, authorization: str = Header(default="")) -> dict:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")
    token = authorization[7:]
    if not auth_service.is_admin(token):
        raise HTTPException(status_code=403, detail="Forbidden: Admin access required")
    
    if auth_service.delete_user(user_id):
        return {"status": "deleted"}
    raise HTTPException(status_code=404, detail="User not found")


@auth_router.post("/logout")
def logout(authorization: str = Header(default="")) -> dict:
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header.")
    token = authorization[7:]
    auth_service.logout(token)
    return {"status": "logged_out"}
