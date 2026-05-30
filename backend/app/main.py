from collections.abc import Callable

from fastapi import FastAPI

from app.ai.gateway import ModelGateway
from app.core.config import get_settings
from app.features.settings.router import router as settings_router
from app.features.settings.secrets import KeyringSecretStore, SecretStore
from app.features.settings.service import SettingsService


def create_app(
    secret_store: SecretStore | None = None,
    gateway_factory: Callable[[str | None], ModelGateway] | None = None,
) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)
    app.state.settings_service = SettingsService(
        secret_store=secret_store or KeyringSecretStore(),
        settings=settings,
        gateway_factory=gateway_factory,
    )

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    app.include_router(settings_router)
    return app
