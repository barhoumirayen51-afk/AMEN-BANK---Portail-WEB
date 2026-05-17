from .admin import admin_router
from .auth import auth_router
from .health import router as health_router
from .stats import stats_router
from .ml import ml_router
from .previsions import previsions_router
from .clients_ml import clients_ml_router

__all__ = ["auth_router", "health_router", "admin_router", "stats_router", "ml_router", "previsions_router", "clients_ml_router"]
