from sqlalchemy import select

from app.db.models import Base, ReportRun, ReportVisual, RunEvent
from app.db.repositories import Repository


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
        original_path="files/file_1/versions/fv_1/original.xlsx",
        checksum="abc123",
    )

    assert file.id.startswith("file_")
    assert file.workspace_id == workspace.id
    assert version.id.startswith("filever_")
    assert version.file_id == file.id
    assert version.checksum == "abc123"
    assert version.original_path == "files/file_1/versions/fv_1/original.xlsx"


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


def test_repository_persists_reporting_lifecycle_events(db_session) -> None:
    repo = Repository(db_session)
    workspace = repo.ensure_default_workspace()
    run = ReportRun(workspace_id=workspace.id, status="pending")
    db_session.add(run)
    db_session.commit()
    db_session.refresh(run)

    events = repo.create_run_lifecycle_events(
        run_id=run.id,
        stage_statuses={
            "scope": "ready",
            "preview": "pending",
            "analysis": "pending",
            "finalization": "pending",
            "reflection": "pending",
        },
    )

    persisted = db_session.scalars(
        select(RunEvent).where(RunEvent.run_id == run.id).order_by(RunEvent.event_type)
    ).all()
    assert len(events) == 5
    assert {(event.event_type, event.status) for event in persisted} == {
        ("scope", "ready"),
        ("preview", "pending"),
        ("analysis", "pending"),
        ("finalization", "pending"),
        ("reflection", "pending"),
    }


def test_report_visual_stores_version_status_and_source_refs(db_session) -> None:
    repo = Repository(db_session)
    workspace = repo.ensure_default_workspace()
    run = ReportRun(workspace_id=workspace.id, status="analysis")
    db_session.add(run)
    db_session.commit()
    db_session.refresh(run)

    visual = ReportVisual(
        run_id=run.id,
        visual_type="bar_chart",
        version=2,
        status="ready",
        source_refs_json='["filever_1:Sheet1!A1:B5"]',
        spec_json='{"title":"Revenue"}',
    )
    db_session.add(visual)
    db_session.commit()
    db_session.refresh(visual)

    assert visual.version == 2
    assert visual.status == "ready"
    assert visual.source_refs_json == '["filever_1:Sheet1!A1:B5"]'
