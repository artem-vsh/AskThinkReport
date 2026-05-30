from collections.abc import Callable
from pathlib import Path

from fastapi import FastAPI
from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.core.config import get_settings
from app.db.models import Base
from app.db.schema import ensure_sqlite_reporting_columns
from app.db.session import SessionLocal
from app.features.chats.router import router as chats_router
from app.features.files.router import router as files_router
from app.features.ingest.router import router as ingest_router
from app.features.reporting.router import router as reporting_router
from app.features.settings.router import router as settings_router
from app.features.settings.secrets import KeyringSecretStore, SecretStore
from app.features.settings.service import SettingsService
from app.jobs.runner import SingleLaneJobRunner
from app.storage.artifacts import ArtifactStore


def create_app(
    secret_store: SecretStore | None = None,
    gateway_factory: Callable[[str | None], ModelGateway] | None = None,
    db_session: Session | None = None,
    session_factory: Callable[[], Session] | None = None,
    artifact_root: str | Path | None = None,
) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)
    factory = session_factory or SessionLocal
    schema_session = db_session or factory()
    engine = schema_session.get_bind()
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_reporting_columns(engine)
    if db_session is None:
        schema_session.close()
    app.state.settings = settings
    app.state.session_factory = factory
    if db_session is not None:
        app.state.test_db_session = db_session
    app.state.artifact_store = ArtifactStore(artifact_root or settings.artifact_root)
    app.state.gateway_factory = gateway_factory or (lambda api_key: ModelGateway(api_key=api_key))
    app.state.job_runner = SingleLaneJobRunner()
    app.state.settings_service = SettingsService(
        secret_store=secret_store or KeyringSecretStore(),
        settings=settings,
        gateway_factory=gateway_factory,
    )

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    app.include_router(settings_router)
    app.include_router(files_router)
    app.include_router(ingest_router)
    app.include_router(chats_router)
    app.include_router(reporting_router)
    return app


app = create_app()
