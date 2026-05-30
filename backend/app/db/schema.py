from sqlalchemy.engine import Engine


SQLITE_COMPAT_COLUMNS = {
    "ingest_questions": {
        "kind": "TEXT NOT NULL DEFAULT 'free_text'",
        "options_json": "TEXT",
        "status": "TEXT NOT NULL DEFAULT 'open'",
        "answer_text": "TEXT",
    },
    "report_runs": {
        "chat_id": "TEXT",
        "question": "TEXT NOT NULL DEFAULT ''",
        "scope_json": "TEXT",
    },
    "report_versions": {
        "kind": "TEXT NOT NULL DEFAULT 'preview'",
        "path": "TEXT NOT NULL DEFAULT ''",
        "source_refs_json": "TEXT",
        "content_markdown": "TEXT",
    },
}


def ensure_sqlite_compat_columns(engine: Engine) -> None:
    if engine.dialect.name != "sqlite":
        return

    with engine.begin() as connection:
        for table_name, columns in SQLITE_COMPAT_COLUMNS.items():
            existing_columns = {
                row[1]
                for row in connection.exec_driver_sql(f"PRAGMA table_info({table_name})").all()
            }
            if not existing_columns:
                continue
            for column_name, definition in columns.items():
                if column_name not in existing_columns:
                    connection.exec_driver_sql(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")


def ensure_sqlite_reporting_columns(engine: Engine) -> None:
    ensure_sqlite_compat_columns(engine)
