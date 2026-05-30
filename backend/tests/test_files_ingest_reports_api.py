from io import BytesIO

from fastapi.testclient import TestClient
from openpyxl import Workbook
from sqlalchemy import select

from app.ai.schemas import ModelResult
from app.db.models import IngestQuestion, ReportVersion, RunEvent
from app.main import create_app


class SequencedGateway:
    def __init__(self, outputs: list[str]) -> None:
        self.outputs = outputs
        self.requests = []

    def generate(self, request):
        self.requests.append(request)
        return ModelResult(output_text=self.outputs.pop(0), raw={"output_text": request.input})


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


def test_ingest_start_generates_questions_through_gateway(tmp_path, db_session) -> None:
    gateway = SequencedGateway(
        [
            '{"questions":[{"question_text":"Which month drives revenue?","status":"open"},'
            '{"question_text":"Are hidden tabs relevant?","status":"open"}]}'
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
    assert gateway.requests[0].instructions
    assert gateway.requests[0].model_settings == {"response_format": "json"}
    persisted = db_session.scalars(select(IngestQuestion)).all()
    assert len(persisted) == 2
    assert (tmp_path / "files" / upload["id"] / "versions" / file_version_id / "questions.json").exists()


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
    versions_response = client.get(f"/api/reports/runs/{run['id']}/versions")
    version = versions_response.json()[0]
    markdown_response = client.get(f"/api/reports/versions/{version['id']}/markdown")

    assert run["status"] == "preview_ready"
    assert version["version"] == 1
    assert version["status"] == "preview"
    assert markdown_response.json() == {"markdown": "# Preview\nRevenue increased."}
    run_dir = tmp_path / "runs" / run["id"]
    assert (run_dir / "scope.json").exists()
    assert (run_dir / "exchange.json").exists()
    assert (run_dir / "status.md").read_text(encoding="utf-8") == "preview_ready\n"
    assert (run_dir / "preview.md").read_text(encoding="utf-8") == "# Preview\nRevenue increased."
    assert (run_dir / "versions" / "preview_v1.md").exists()
    assert db_session.scalar(select(ReportVersion).where(ReportVersion.run_id == run["id"]))
    events = db_session.scalars(select(RunEvent).where(RunEvent.run_id == run["id"])).all()
    assert {(event.event_type, event.status) for event in events} == {
        ("scope", "ready"),
        ("preview", "ready"),
        ("analysis", "pending"),
        ("finalization", "pending"),
        ("reflection", "pending"),
    }
