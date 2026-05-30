import pytest
from sqlalchemy.exc import IntegrityError

from app.db.models import Base, FileVersion
from app.db.session import create_session_factory


def test_sqlite_session_factory_enforces_foreign_keys(tmp_path) -> None:
    factory = create_session_factory(f"sqlite+pysqlite:///{tmp_path / 'fk.sqlite'}")
    engine = factory.kw["bind"]
    Base.metadata.create_all(engine)

    with factory() as session:
        session.add(
            FileVersion(
                file_id="file_missing",
                original_filename="missing.xlsx",
                original_path="files/missing/original.xlsx",
            )
        )

        with pytest.raises(IntegrityError):
            session.commit()
