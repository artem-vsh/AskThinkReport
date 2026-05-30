from app.db.repositories import Repository
from app.db.models import Base


def test_repository_creates_default_workspace_once(db_session) -> None:
    repo = Repository(db_session)

    first = repo.ensure_default_workspace()
    second = repo.ensure_default_workspace()

    assert first.id == second.id
    assert first.name == "Default"


def test_repository_creates_files_and_versions(db_session) -> None:
    repo = Repository(db_session)
    workspace = repo.ensure_default_workspace()

    file = repo.create_file(workspace_id=workspace.id, display_name="messy.xlsx")
    version = repo.create_file_version(
        file_id=file.id,
        original_filename="messy.xlsx",
        checksum="abc123",
    )

    assert file.id.startswith("file_")
    assert file.workspace_id == workspace.id
    assert version.id.startswith("filever_")
    assert version.file_id == file.id
    assert version.checksum == "abc123"


def test_future_ready_tables_are_part_of_schema(db_session) -> None:
    table_names = set(Base.metadata.tables)

    assert {
        "run_events",
        "model_invocations",
        "prompt_versions",
        "report_visuals",
        "workbook_dependencies",
        "dependency_issues",
    }.issubset(table_names)
