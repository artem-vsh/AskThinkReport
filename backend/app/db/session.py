from collections.abc import Generator

from fastapi import Request
from sqlalchemy import event
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def _enable_sqlite_foreign_keys(engine: Engine) -> None:
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def create_session_factory(database_url: str | None = None) -> sessionmaker[Session]:
    url = database_url or get_settings().database_url
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    engine = create_engine(url, connect_args=connect_args)
    if url.startswith("sqlite"):
        _enable_sqlite_foreign_keys(engine)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)


SessionLocal = create_session_factory()


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session


def get_request_db(request: Request) -> Generator[Session, None, None]:
    test_session = getattr(request.app.state, "test_db_session", None)
    if test_session is not None:
        yield test_session
        return

    session_factory = getattr(request.app.state, "session_factory", SessionLocal)
    session = session_factory()
    try:
        yield session
    finally:
        session.close()
