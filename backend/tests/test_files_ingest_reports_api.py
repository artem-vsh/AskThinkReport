from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
from openpyxl import Workbook
from sqlalchemy import select

from app.ai.schemas import ModelResult
from app.db.models import File, IngestJob, IngestQuestion, ReportRun, ReportVersion, RunEvent
from app.features.settings.secrets import InMemorySecretStore
from app.main import create_app
from app.storage.artifacts import ArtifactStore


class SequencedGateway:
    def __init__(self, outputs: list[str]) -> None:
        self.outputs = outputs
        self.requests = []

    def generate(self, request):
        self.requests.append(request)
        return ModelResult(output_text=self.outputs.pop(0), raw={"output_text": request.input})


class FailingGateway:
    def __init__(self, error: Exception) -> None:
        self.error = error

    def generate(self, request):
        raise self.error


class TrackingSessionFactory:
    def __init__(self, session) -> None:
        self.session = session
        self.calls = 0
        self.closes = 0

    def __call__(self):
        self.calls += 1
        outer = self

        class Wrapper:
            def __getattr__(self, name):
                return getattr(outer.session, name)

            def close(self):
                outer.closes += 1

        return Wrapper()


class FailingQuestionsPath:
    def write_text(self, text: str, encoding: str = "utf-8") -> int:
        raise OSError("questions artifact write failed")


class FailingQuestionsArtifactStore(ArtifactStore):
    def file_version_paths(self, file_id: str, file_version_id: str):
        paths = super().file_version_paths(file_id, file_version_id)
        return paths.__class__(
            original=paths.original,
            structure=paths.structure,
            lineage_markdown=paths.lineage_markdown,
            lineage_json=paths.lineage_json,
            questions=FailingQuestionsPath(),
            answers=paths.answers,
            dependency_issues=paths.dependency_issues,
        )


def make_workbook_bytes() -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Visible Sheet"
    sheet["A1"] = "Revenue"
    sheet["B1"] = "=SUM(B2:B3)"
    sheet["B2"] = 10
    sheet["B3"] = 20
    sheet.merge_cells("C1:D1")
    hidden = workbook.create_sheet("Hidden Data")
    hidden.sheet_state = "hidden"
    hidden["A1"] = "secret"
    workbook.create_named_range("RevenueTotal", sheet, "$B$1")
    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def test_files_api_uploads_workbook_and_extracts_structure(tmp_path, db_session) -> None:
    client = TestClient(create_app(db_session=db_session, artifact_root=tmp_path))

    response = client.post(
        "/api/files",
        files={
            "file": (
                "messy.xlsx",
                make_workbook_bytes(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["display_name"] == "messy.xlsx"
    assert payload["latest_version"]["original_filename"] == "messy.xlsx"
    assert payload["latest_version"]["checksum"]
    original_path = tmp_path / payload["latest_version"]["original_path"]
    assert original_path.exists()
    assert payload["structure"]["sheets"][0]["name"] == "Visible Sheet"
    assert payload["structure"]["sheets"][0]["dimensions"] == "A1:D3"
    assert payload["structure"]["sheets"][0]["hidden_state"] == "visible"
    assert payload["structure"]["sheets"][0]["merged_ranges"] == ["C1:D1"]
    assert payload["structure"]["sheets"][0]["formulas"] == [{"cell": "B1", "formula": "=SUM(B2:B3)"}]
    assert payload["structure"]["sheets"][1]["hidden_state"] == "hidden"
    assert payload["structure"]["defined_names"] == [{"name": "RevenueTotal", "destinations": ["Visible Sheet!$B$1"]}]


def test_app_uses_request_scoped_sessions(tmp_path, db_session) -> None:
    session_factory = TrackingSessionFactory(db_session)
    client = TestClient(create_app(session_factory=session_factory, artifact_root=tmp_path))
    initial_calls = session_factory.calls
    initial_closes = session_factory.closes

    first = client.get("/api/health")
    second = client.post("/api/chats", json={"title": "Scoped"})

    assert first.status_code == 200
    assert second.status_code == 200
    assert session_factory.calls - initial_calls == 1
    assert session_factory.closes - initial_closes == 1


def test_file_upload_parse_failure_does_not_commit_rows(tmp_path, db_session) -> None:
    client = TestClient(create_app(db_session=db_session, artifact_root=tmp_path))

    response = client.post("/api/files", files={"file": ("broken.xlsx", b"not an excel file")})

    assert response.status_code == 400
    assert db_session.scalars(select(File)).all() == []


def test_ingest_start_generates_questions_through_gateway(tmp_path, db_session) -> None:
    gateway = SequencedGateway(
        [
            '{"questions":[{"question_text":"Which month drives revenue?","kind":"free_text","status":"open"},'
            '{"question_text":"Are hidden tabs relevant?","kind":"single_select","options":["yes","no"],"status":"open"}]}'
        ]
    )
    client = TestClient(
        create_app(db_session=db_session, artifact_root=tmp_path, gateway_factory=lambda _: gateway)
    )
    upload = client.post("/api/files", files={"file": ("messy.xlsx", make_workbook_bytes())}).json()
    file_version_id = upload["latest_version"]["id"]

    start = client.post(f"/api/ingest/{file_version_id}/start")
    questions_response = client.get(f"/api/ingest/{file_version_id}/questions")

    assert start.status_code == 200
    assert start.json()["status"] == "completed"
    assert questions_response.status_code == 200
    assert [item["question_text"] for item in questions_response.json()] == [
        "Which month drives revenue?",
        "Are hidden tabs relevant?",
    ]
    assert questions_response.json()[1]["kind"] == "single_select"
    assert questions_response.json()[1]["options"] == ["yes", "no"]
    assert gateway.requests[0].instructions
    assert gateway.requests[0].model_settings == {"response_format": "json"}
    persisted = db_session.scalars(select(IngestQuestion)).all()
    assert len(persisted) == 2
    assert persisted[1].kind == "single_select"
    assert persisted[1].options_json == '["yes", "no"]'
    assert (tmp_path / "files" / upload["id"] / "versions" / file_version_id / "questions.json").exists()


def test_ingest_gateway_uses_configured_api_key(tmp_path, db_session) -> None:
    gateway = SequencedGateway(['{"questions":[]}'])
    seen_api_keys = []
    secret_store = InMemorySecretStore()
    client = TestClient(
        create_app(
            db_session=db_session,
            artifact_root=tmp_path,
            secret_store=secret_store,
            gateway_factory=lambda api_key: seen_api_keys.append(api_key) or gateway,
        )
    )
    client.put("/api/settings/api-key", json={"api_key": "sk-stored"})
    upload = client.post("/api/files", files={"file": ("messy.xlsx", make_workbook_bytes())}).json()

    response = client.post(f"/api/ingest/{upload['latest_version']['id']}/start")

    assert response.status_code == 200
    assert seen_api_keys[-1] == "sk-stored"


def test_ingest_failure_marks_job_failed(tmp_path, db_session) -> None:
    client = TestClient(
        create_app(
            db_session=db_session,
            artifact_root=tmp_path,
            gateway_factory=lambda _: FailingGateway(RuntimeError("model unavailable")),
        )
    )
    upload = client.post("/api/files", files={"file": ("messy.xlsx", make_workbook_bytes())}).json()

    response = client.post(f"/api/ingest/{upload['latest_version']['id']}/start")

    assert response.status_code == 500
    job = db_session.scalar(select(IngestJob))
    assert job is not None
    assert job.status == "failed"
    assert "model unavailable" in (job.error_text or "")


def test_ingest_questions_artifact_failure_leaves_no_questions_visible(tmp_path, db_session) -> None:
    gateway = SequencedGateway(
        [
            '{"questions":[{"question_text":"Which month drives revenue?","kind":"free_text","status":"open"}]}'
        ]
    )
    client = TestClient(
        create_app(db_session=db_session, artifact_root=tmp_path, gateway_factory=lambda _: gateway)
    )
    client.app.state.artifact_store = FailingQuestionsArtifactStore(Path(tmp_path))
    upload = client.post("/api/files", files={"file": ("messy.xlsx", make_workbook_bytes())}).json()
    file_version_id = upload["latest_version"]["id"]

    response = client.post(f"/api/ingest/{file_version_id}/start")
    questions = client.get(f"/api/ingest/{file_version_id}/questions")

    assert response.status_code == 500
    job = db_session.scalar(select(IngestJob))
    assert job is not None
    assert job.status == "failed"
    assert "questions artifact write failed" in (job.error_text or "")
    assert questions.status_code == 200
    assert questions.json() == []
    assert db_session.scalars(select(IngestQuestion)).all() == []


def test_reporting_run_creates_preview_artifacts_versions_and_pending_events(tmp_path, db_session) -> None:
    gateway = SequencedGateway(
        [
            '{"scope":{"sheets":["Visible Sheet"],"question":"What changed?"}}',
            '{"markdown":"# Preview\\nRevenue increased.","exchange":{"summary":"drafted preview"}}',
        ]
    )
    client = TestClient(
        create_app(db_session=db_session, artifact_root=tmp_path, gateway_factory=lambda _: gateway)
    )
    chat = client.post("/api/chats", json={"title": "May review"}).json()

    run_response = client.post(
        "/api/reports/runs",
        json={"chat_id": chat["id"], "question": "What changed?"},
    )

    assert run_response.status_code == 200
    run = run_response.json()
    assert run["question"] == "What changed?"
    versions_response = client.get(f"/api/reports/runs/{run['id']}/versions")
    version = versions_response.json()[0]
    markdown_response = client.get(f"/api/reports/versions/{version['id']}/markdown")

    assert run["status"] == "preview_ready"
    assert version["version"] == 1
    assert version["status"] == "preview"
    assert version["kind"] == "preview"
    assert markdown_response.json() == {"markdown": "# Preview\nRevenue increased."}
    run_dir = tmp_path / "runs" / run["id"]
    assert (run_dir / "scope.json").exists()
    assert (run_dir / "exchange.json").exists()
    assert (run_dir / "status.md").read_text(encoding="utf-8") == "preview_ready\n"
    assert (run_dir / "preview.md").read_text(encoding="utf-8") == "# Preview\nRevenue increased."
    assert (run_dir / "versions" / "preview_v1.md").exists()
    assert (tmp_path / version["path"]).exists()
    persisted_version = db_session.scalar(select(ReportVersion).where(ReportVersion.run_id == run["id"]))
    assert persisted_version is not None
    assert persisted_version.kind == "preview"
    assert persisted_version.path == version["path"]
    persisted_run = db_session.scalar(select(ReportRun).where(ReportRun.id == run["id"]))
    assert persisted_run is not None
    assert persisted_run.question == "What changed?"
    events = db_session.scalars(select(RunEvent).where(RunEvent.run_id == run["id"])).all()
    assert {(event.event_type, event.status) for event in events} == {
        ("scope", "ready"),
        ("preview", "ready"),
        ("analysis", "pending"),
        ("finalization", "pending"),
        ("reflection", "pending"),
    }


def test_reporting_gateway_uses_configured_api_key(tmp_path, db_session) -> None:
    gateway = SequencedGateway(
        [
            '{"scope":{"question":"What changed?"}}',
            '{"markdown":"# Preview","exchange":{}}',
        ]
    )
    seen_api_keys = []
    secret_store = InMemorySecretStore()
    client = TestClient(
        create_app(
            db_session=db_session,
            artifact_root=tmp_path,
            secret_store=secret_store,
            gateway_factory=lambda api_key: seen_api_keys.append(api_key) or gateway,
        )
    )
    client.put("/api/settings/api-key", json={"api_key": "sk-reporting"})
    chat = client.post("/api/chats", json={"title": "May review"}).json()

    response = client.post("/api/reports/runs", json={"chat_id": chat["id"], "question": "What changed?"})

    assert response.status_code == 200
    assert seen_api_keys[-1] == "sk-reporting"


def test_reporting_failure_marks_run_failed_and_records_event(tmp_path, db_session) -> None:
    client = TestClient(
        create_app(
            db_session=db_session,
            artifact_root=tmp_path,
            gateway_factory=lambda _: FailingGateway(RuntimeError("scope failed")),
        )
    )
    chat = client.post("/api/chats", json={"title": "May review"}).json()

    response = client.post("/api/reports/runs", json={"chat_id": chat["id"], "question": "What changed?"})

    assert response.status_code == 500
    run = db_session.scalar(select(ReportRun))
    assert run is not None
    assert run.status == "failed"
    events = db_session.scalars(select(RunEvent).where(RunEvent.run_id == run.id)).all()
    assert [(event.event_type, event.status) for event in events] == [("error", "failed")]
    assert "scope failed" in (events[0].payload_json or "")
