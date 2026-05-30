# Ask Think Report Scaffold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first runnable local-first scaffold for Ask Think Report: React app, FastAPI backend, SQLite metadata, local artifact store, SDK-backed model gateway, modular ingest/reporting boundaries, and working screen/API flows ready for real Excel testing.

**Architecture:** The implementation uses a feature-sliced React/Vite frontend and a feature-sliced FastAPI backend. SQLite and local files are the first persistence adapters, but domain services depend on repository/storage/model interfaces so Postgres, server workers, and parallel execution can be added later without rewriting screens or orchestration.

**Tech Stack:** React, Vite, TypeScript, Vitest, Testing Library, FastAPI, Pydantic v2, SQLAlchemy 2, SQLite, openpyxl, OpenAI Python SDK, keyring, pytest, httpx.

---

## Scope For This Plan

This plan creates the runnable scaffold and first functional loops:

- local app shell with Chat, Ingest, Report Drawer, Settings, Chats tab, and Excels tab
- backend health, settings, files, ingest, chats, and reports routers
- SQLite schema and repository interfaces
- local artifact store
- OpenAI SDK model gateway and prompt registry shape
- workbook upload, workbook structure extraction, and ingest job lifecycle
- report run lifecycle with scope, preview, analysis, finalization, reflection states
- typed frontend API clients and polling hooks
- tests that protect module boundaries and core state transitions

Real Excel accuracy will be hardened after the user provides sample workbooks. The scaffold must still call the real SDK when configured; tests use injected deterministic clients so they do not spend tokens or depend on network.

## Non-Cheating Acceptance Gates

These gates are mandatory for the scaffold. Passing tests or rendering static screens is not enough.

- Runtime model paths must go through `ModelGateway` and the OpenAI SDK adapter. Tests may inject deterministic clients, but there must be a no-token seam test proving the SDK adapter receives configured credentials and request payloads.
- Settings must include a model connection test endpoint and frontend action. Tests mock the model call; the product path still uses `ModelGateway`.
- Reporting runs must persist lifecycle state for scope, preview, analysis, finalization, and reflection. A scaffold may leave later stages pending, but it may not silently skip them or mark the run complete after preview only.
- Prompt modules must include metadata, not only Markdown: key, version, response format, variant id, schema names, parser name, and eval fixture ids. This keeps A/B tests and evals possible.
- The schema must include minimum future-ready records for run events, model invocations, prompt versions, report visuals, workbook dependencies, dependency issues, and artifact source references.
- Report visuals and report artifacts must include source references and status/version metadata; a rendered Markdown image without lineage is not sufficient.
- Frontend features must use typed API modules. Raw `fetch` belongs only in `frontend/src/shared/api/client.ts`.

## File Structure

Create this structure.

```text
backend/
  pyproject.toml
  app/
    __init__.py
    main.py
    core/
      __init__.py
      config.py
      errors.py
    db/
      __init__.py
      models.py
      repositories.py
      session.py
    storage/
      __init__.py
      artifacts.py
    jobs/
      __init__.py
      runner.py
    ai/
      __init__.py
      gateway.py
      schemas.py
      prompts/
        __init__.py
        registry.py
        ingest_lineage/v1.md
        ingest_questions/v1.md
        dependency_detection/v1.md
        version_comparison/v1.md
        scope_finder/v1.md
        report_preview/v1.md
        report_analysis/v1.md
        report_revision/v1.md
        report_finalization/v1.md
        report_reflection/v1.md
    features/
      files/
        __init__.py
        router.py
        schemas.py
        service.py
        workbook_parser.py
      ingest/
        __init__.py
        router.py
        schemas.py
        service.py
      chats/
        __init__.py
        router.py
        schemas.py
        service.py
      reporting/
        __init__.py
        router.py
        schemas.py
        service.py
      settings/
        __init__.py
        router.py
        schemas.py
        service.py
        secrets.py
  tests/
    conftest.py
    test_health.py
    test_artifact_store.py
    test_db_repositories.py
    test_prompt_registry.py
    test_model_gateway.py
    test_settings_api.py
    test_files_api.py
    test_ingest_service.py
    test_reporting_service.py

frontend/
  package.json
  index.html
  vite.config.ts
  tsconfig.json
  tsconfig.node.json
  src/
    main.tsx
    App.tsx
    App.test.tsx
    styles.css
    shared/
      api/
        client.ts
        types.ts
      ui/
        Button.tsx
        StatusBadge.tsx
        Tabs.tsx
      hooks/
        usePolling.ts
    features/
      leftRail/
        LeftRail.tsx
        leftRail.css
        chatsTab/
          ChatsTab.tsx
          ChatsTab.test.tsx
        excelsTab/
          ExcelsTab.tsx
          ExcelsTab.test.tsx
      chat/
        ChatWorkspace.tsx
        ChatComposer.tsx
        RunProgress.tsx
        ChatWorkspace.test.tsx
      ingest/
        IngestScreen.tsx
        IngestQuestions.tsx
        IngestScreen.test.tsx
      reportDrawer/
        ReportDrawer.tsx
        ReportVersionPicker.tsx
        ReportMarkdown.tsx
        ReportDrawer.test.tsx
      settings/
        SettingsScreen.tsx
        SettingsScreen.test.tsx
```

Do not merge these feature folders into a single large `App.tsx`. Each folder should remain owned by one conceptual feature so subagents can work independently.

## Task 1: Repository Bootstrap And Backend Health

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/app/__init__.py`
- Create: `backend/app/main.py`
- Create: `backend/app/core/config.py`
- Create: `backend/tests/test_health.py`
- Modify: `.gitignore`

- [ ] **Step 1: Write the failing backend health test**

Create `backend/tests/test_health.py`:

```python
from fastapi.testclient import TestClient

from app.main import create_app


def test_health_returns_ok():
    client = TestClient(create_app())

    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "app": "AskThinkReport"}
```

- [ ] **Step 2: Run the test and verify it fails**

Run:

```bash
cd backend
uv run pytest tests/test_health.py -q
```

Expected: FAIL because `app.main` does not exist yet.

- [ ] **Step 3: Add backend package configuration**

Create `backend/pyproject.toml`:

```toml
[project]
name = "ask-think-report-backend"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
  "fastapi>=0.115.0",
  "uvicorn[standard]>=0.32.0",
  "pydantic>=2.9.0",
  "pydantic-settings>=2.6.0",
  "sqlalchemy>=2.0.35",
  "openpyxl>=3.1.5",
  "python-multipart>=0.0.12",
  "openai>=1.54.0",
  "keyring>=25.4.0",
]

[dependency-groups]
dev = [
  "pytest>=8.3.0",
  "pytest-asyncio>=0.24.0",
  "httpx>=0.27.2",
]

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]
```

Create `backend/app/__init__.py`:

```python
__all__ = ["main"]
```

Create `backend/app/core/config.py`:

```python
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AskThinkReport"
    database_url: str = "sqlite:///./askthinkreport.dev.sqlite"
    app_data_dir: Path = Path.home() / "Library" / "Application Support" / "AskThinkReport"
    default_model: str = "gpt-4.1"

    model_config = SettingsConfigDict(env_prefix="ATR_", env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

Create `backend/app/main.py`:

```python
from fastapi import FastAPI

from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    return app


app = create_app()
```

Modify `.gitignore`:

```gitignore
.superpowers/
.DS_Store
backend/.venv/
backend/.pytest_cache/
backend/__pycache__/
backend/askthinkreport.dev.sqlite
frontend/node_modules/
frontend/dist/
frontend/.vite/
```

- [ ] **Step 4: Run the backend health test and verify it passes**

Run:

```bash
cd backend
uv run pytest tests/test_health.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add .gitignore backend
git commit -m "chore: scaffold backend health app"
```

## Task 2: Database Models, Repositories, And Artifact Store

**Files:**
- Create: `backend/app/db/models.py`
- Create: `backend/app/db/session.py`
- Create: `backend/app/db/repositories.py`
- Create: `backend/app/storage/artifacts.py`
- Create: `backend/app/core/errors.py`
- Create: `backend/tests/conftest.py`
- Create: `backend/tests/test_artifact_store.py`
- Create: `backend/tests/test_db_repositories.py`

- [ ] **Step 1: Write artifact store tests**

Create `backend/tests/test_artifact_store.py`:

```python
from app.storage.artifacts import ArtifactStore


def test_file_version_paths_are_stable(tmp_path):
    store = ArtifactStore(tmp_path)

    paths = store.file_version_paths("file_1", "version_1")

    assert paths.original.name == "original.xlsx"
    assert paths.structure.name == "structure.json"
    assert paths.lineage_md.name == "lineage.md"
    assert paths.answers.name == "answers.json"
    assert paths.version_dir.exists()


def test_run_paths_include_exchange_versions_and_visuals(tmp_path):
    store = ArtifactStore(tmp_path)

    paths = store.run_paths("run_1")
    visual_dir = store.visual_dir("run_1", "visual_1")

    assert paths.scope.name == "scope.json"
    assert paths.exchange.name == "exchange.json"
    assert paths.versions_dir.exists()
    assert visual_dir.name == "visual_1"
    assert visual_dir.exists()
```

- [ ] **Step 2: Write repository tests**

Create `backend/tests/conftest.py`:

```python
from collections.abc import Generator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.models import Base


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
```

Create `backend/tests/test_db_repositories.py`:

```python
from app.db.repositories import Repository


def test_repository_creates_workspace_and_file_version(db_session):
    repo = Repository(db_session)

    workspace = repo.ensure_default_workspace()
    file = repo.create_file(workspace.id, "Revenue Model.xlsx")
    version = repo.create_file_version(file.id, "sha256:abc", "files/file_1/versions/version_1/original.xlsx")

    assert workspace.name == "Local Workspace"
    assert file.display_name == "Revenue Model.xlsx"
    assert version.file_id == file.id
    assert version.status == "uploaded"
```

- [ ] **Step 3: Run tests and verify they fail**

Run:

```bash
cd backend
uv run pytest tests/test_artifact_store.py tests/test_db_repositories.py -q
```

Expected: FAIL because storage and db modules are not implemented.

- [ ] **Step 4: Implement errors and artifact paths**

Create `backend/app/core/errors.py`:

```python
class AppError(Exception):
    def __init__(self, message: str, code: str = "app_error") -> None:
        self.message = message
        self.code = code
        super().__init__(message)
```

Create `backend/app/storage/artifacts.py`:

```python
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class FileVersionPaths:
    version_dir: Path
    original: Path
    structure: Path
    lineage_md: Path
    lineage_json: Path
    questions: Path
    answers: Path
    dependency_issues: Path


@dataclass(frozen=True)
class RunPaths:
    run_dir: Path
    scope: Path
    status: Path
    exchange: Path
    preview: Path
    analysis_results: Path
    final: Path
    reflection: Path
    versions_dir: Path
    visuals_dir: Path


class ArtifactStore:
    def __init__(self, root: Path) -> None:
        self.root = root
        self.root.mkdir(parents=True, exist_ok=True)

    def file_version_paths(self, file_id: str, file_version_id: str) -> FileVersionPaths:
        version_dir = self.root / "files" / file_id / "versions" / file_version_id
        version_dir.mkdir(parents=True, exist_ok=True)
        return FileVersionPaths(
            version_dir=version_dir,
            original=version_dir / "original.xlsx",
            structure=version_dir / "structure.json",
            lineage_md=version_dir / "lineage.md",
            lineage_json=version_dir / "lineage.json",
            questions=version_dir / "questions.json",
            answers=version_dir / "answers.json",
            dependency_issues=version_dir / "dependency_issues.json",
        )

    def run_paths(self, run_id: str) -> RunPaths:
        run_dir = self.root / "runs" / run_id
        versions_dir = run_dir / "versions"
        visuals_dir = run_dir / "visuals"
        versions_dir.mkdir(parents=True, exist_ok=True)
        visuals_dir.mkdir(parents=True, exist_ok=True)
        return RunPaths(
            run_dir=run_dir,
            scope=run_dir / "scope.json",
            status=run_dir / "status.md",
            exchange=run_dir / "exchange.json",
            preview=run_dir / "preview.md",
            analysis_results=run_dir / "analysis_results.json",
            final=run_dir / "final.md",
            reflection=run_dir / "reflection.json",
            versions_dir=versions_dir,
            visuals_dir=visuals_dir,
        )

    def visual_dir(self, run_id: str, visual_id: str) -> Path:
        visual_dir = self.root / "runs" / run_id / "visuals" / visual_id
        visual_dir.mkdir(parents=True, exist_ok=True)
        return visual_dir
```

- [ ] **Step 5: Implement database models and repositories**

Create `backend/app/db/models.py`:

```python
from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex}"


def utc_now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class Workspace(Base):
    __tablename__ = "workspaces"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("workspace"))
    name: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class File(Base):
    __tablename__ = "files"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("file"))
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id"))
    display_name: Mapped[str]
    active: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    versions: Mapped[list["FileVersion"]] = relationship(back_populates="file")


class FileVersion(Base):
    __tablename__ = "file_versions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("file_version"))
    file_id: Mapped[str] = mapped_column(ForeignKey("files.id"))
    checksum: Mapped[str]
    original_path: Mapped[str]
    status: Mapped[str] = mapped_column(default="uploaded")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    file: Mapped[File] = relationship(back_populates="versions")


class IngestQuestion(Base):
    __tablename__ = "ingest_questions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("question"))
    file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"))
    prompt: Mapped[str] = mapped_column(Text)
    kind: Mapped[str]
    options_json: Mapped[str] = mapped_column(Text, default="[]")
    answer_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(default="open")


class Chat(Base):
    __tablename__ = "chats"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("chat"))
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id"))
    title: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class ReportRun(Base):
    __tablename__ = "report_runs"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("run"))
    chat_id: Mapped[str] = mapped_column(ForeignKey("chats.id"))
    question: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(default="scope_pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class ReportVersion(Base):
    __tablename__ = "report_versions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("report_version"))
    run_id: Mapped[str] = mapped_column(ForeignKey("report_runs.id"))
    kind: Mapped[str]
    path: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class Artifact(Base):
    __tablename__ = "artifacts"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("artifact"))
    owner_id: Mapped[str]
    artifact_type: Mapped[str]
    path: Mapped[str]
    checksum: Mapped[str | None] = mapped_column(Text, nullable=True)
    producer: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
```

Create `backend/app/db/session.py`:

```python
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.models import Base


def create_session_factory(database_url: str | None = None) -> sessionmaker[Session]:
    url = database_url or get_settings().database_url
    engine = create_engine(url, connect_args={"check_same_thread": False} if url.startswith("sqlite") else {}, future=True)
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


SessionLocal = create_session_factory()


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session
```

Create `backend/app/db/repositories.py`:

```python
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import File, FileVersion, Workspace


class Repository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def ensure_default_workspace(self) -> Workspace:
        workspace = self.session.scalar(select(Workspace).limit(1))
        if workspace is not None:
            return workspace
        workspace = Workspace(name="Local Workspace")
        self.session.add(workspace)
        self.session.commit()
        self.session.refresh(workspace)
        return workspace

    def create_file(self, workspace_id: str, display_name: str) -> File:
        file = File(workspace_id=workspace_id, display_name=display_name)
        self.session.add(file)
        self.session.commit()
        self.session.refresh(file)
        return file

    def create_file_version(self, file_id: str, checksum: str, original_path: str) -> FileVersion:
        version = FileVersion(file_id=file_id, checksum=checksum, original_path=original_path)
        self.session.add(version)
        self.session.commit()
        self.session.refresh(version)
        return version
```

- [ ] **Step 6: Run tests and verify they pass**

Run:

```bash
cd backend
uv run pytest tests/test_artifact_store.py tests/test_db_repositories.py -q
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/app/db backend/app/storage backend/app/core backend/tests
git commit -m "feat: add local db and artifact store"
```

## Task 3: Prompt Registry And SDK Model Gateway

**Files:**
- Create: `backend/app/ai/schemas.py`
- Create: `backend/app/ai/gateway.py`
- Create: `backend/app/ai/prompts/registry.py`
- Create: prompt files under `backend/app/ai/prompts/*/v1.md`
- Create: `backend/tests/test_prompt_registry.py`
- Create: `backend/tests/test_model_gateway.py`

- [ ] **Step 1: Write prompt registry tests**

Create `backend/tests/test_prompt_registry.py`:

```python
from app.ai.prompts.registry import PromptRegistry


def test_registry_loads_scope_finder_prompt():
    registry = PromptRegistry()

    prompt = registry.get("scope_finder", "v1")

    assert prompt.key == "scope_finder"
    assert prompt.version == "v1"
    assert "top-down" in prompt.template.lower()
    assert prompt.model_settings["response_format"] == "json"
```

- [ ] **Step 2: Write model gateway tests with an injected client**

Create `backend/tests/test_model_gateway.py`:

```python
from app.ai.gateway import ModelGateway
from app.ai.schemas import ModelRequest


class DeterministicClient:
    def responses_create(self, **kwargs):
        return {
            "id": "response_1",
            "output_text": "{\"status\":\"ok\",\"message\":\"ready\"}",
            "model": kwargs["model"],
        }


def test_model_gateway_records_structured_response():
    gateway = ModelGateway(client=DeterministicClient(), default_model="gpt-test")

    result = gateway.run(ModelRequest(prompt_key="settings_test", prompt_version="v1", input_text="ping"))

    assert result.output_text == "{\"status\":\"ok\",\"message\":\"ready\"}"
    assert result.model == "gpt-test"
    assert result.prompt_key == "settings_test"
```

- [ ] **Step 3: Run tests and verify they fail**

Run:

```bash
cd backend
uv run pytest tests/test_prompt_registry.py tests/test_model_gateway.py -q
```

Expected: FAIL because AI modules are missing.

- [ ] **Step 4: Implement AI schemas and gateway**

Create `backend/app/ai/schemas.py`:

```python
from pydantic import BaseModel, Field


class ModelRequest(BaseModel):
    prompt_key: str
    prompt_version: str = "v1"
    input_text: str
    model: str | None = None
    metadata: dict[str, str] = Field(default_factory=dict)


class ModelResult(BaseModel):
    prompt_key: str
    prompt_version: str
    model: str
    output_text: str
    raw_id: str | None = None
```

Create `backend/app/ai/gateway.py`:

```python
from typing import Any, Protocol

from openai import OpenAI

from app.ai.schemas import ModelRequest, ModelResult
from app.core.config import get_settings


class ResponseClient(Protocol):
    def responses_create(self, **kwargs: Any) -> Any:
        raise NotImplementedError


class OpenAIResponseClient:
    def __init__(self, api_key: str | None = None) -> None:
        self.client = OpenAI(api_key=api_key)

    def responses_create(self, **kwargs: Any) -> Any:
        return self.client.responses.create(**kwargs)


class ModelGateway:
    def __init__(self, client: ResponseClient | None = None, default_model: str | None = None) -> None:
        self.client = client or OpenAIResponseClient()
        self.default_model = default_model or get_settings().default_model

    def run(self, request: ModelRequest) -> ModelResult:
        model = request.model or self.default_model
        raw = self.client.responses_create(model=model, input=request.input_text)
        if isinstance(raw, dict):
            output_text = str(raw.get("output_text", ""))
            raw_id = raw.get("id")
            raw_model = raw.get("model", model)
        else:
            output_text = getattr(raw, "output_text", "")
            raw_id = getattr(raw, "id", None)
            raw_model = getattr(raw, "model", model)
        return ModelResult(
            prompt_key=request.prompt_key,
            prompt_version=request.prompt_version,
            model=str(raw_model),
            output_text=output_text,
            raw_id=str(raw_id) if raw_id is not None else None,
        )
```

- [ ] **Step 5: Implement prompt registry and prompt files**

Create `backend/app/ai/prompts/registry.py`:

```python
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class PromptDefinition:
    key: str
    version: str
    template: str
    model_settings: dict[str, str]


class PromptRegistry:
    def __init__(self, root: Path | None = None) -> None:
        self.root = root or Path(__file__).parent

    def get(self, key: str, version: str = "v1") -> PromptDefinition:
        path = self.root / key / f"{version}.md"
        template = path.read_text()
        return PromptDefinition(
            key=key,
            version=version,
            template=template,
            model_settings={"response_format": "json"},
        )
```

Create each prompt file with this exact content pattern, changing the title and mission for each key.

Example `backend/app/ai/prompts/scope_finder/v1.md`:

```markdown
# Scope Finder v1

You are the scope finder for Ask Think Report.

Work top-down, fact-based, and concise. Do not invent facts. Read the available Excel lineage artifacts and select which workbook versions are in scope for the user's report question.

Return JSON with:
- included_file_version_ids
- excluded_file_version_ids
- rationale_by_file
- missing_dependencies
- uncertainty
```

Required prompt mission lines:

```text
ingest_lineage: Build detailed workbook lineage with cells, formulas, assumptions, dependencies, and caveats.
ingest_questions: Ask targeted analyst questions where lineage is ambiguous; avoid over-assuming.
dependency_detection: Detect explicit and semantic cross-workbook dependencies.
version_comparison: Compare workbook versions and identify semantic changes.
report_preview: Draft a top-down preview report with data needs and visual specs.
report_analysis: Compute requested analysis from grounded workbook lineage and exchange requests.
report_revision: Revise a live draft based on user suggestions and identify changed analysis needs.
report_finalization: Replace provisional draft values with actual sourced data and visuals.
report_reflection: Check whether the report answers the question and whether more analysis is needed.
```

- [ ] **Step 6: Run AI tests**

Run:

```bash
cd backend
uv run pytest tests/test_prompt_registry.py tests/test_model_gateway.py -q
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/app/ai backend/tests/test_prompt_registry.py backend/tests/test_model_gateway.py
git commit -m "feat: add prompt registry and model gateway"
```

## Task 4: Settings And Local Secret Handling

**Files:**
- Create: `backend/app/features/settings/schemas.py`
- Create: `backend/app/features/settings/secrets.py`
- Create: `backend/app/features/settings/service.py`
- Create: `backend/app/features/settings/router.py`
- Modify: `backend/app/main.py`
- Create: `backend/tests/test_settings_api.py`

- [ ] **Step 1: Write settings API tests**

Create `backend/tests/test_settings_api.py`:

```python
from fastapi.testclient import TestClient

from app.features.settings.secrets import InMemorySecretStore
from app.main import create_app


def test_settings_round_trip_api_key():
    app = create_app(secret_store=InMemorySecretStore())
    client = TestClient(app)

    response = client.put("/api/settings/api-key", json={"api_key": "sk-test"})

    assert response.status_code == 200
    assert response.json()["configured"] is True
    assert client.get("/api/settings").json()["api_key_configured"] is True
```

- [ ] **Step 2: Run test and verify it fails**

Run:

```bash
cd backend
uv run pytest tests/test_settings_api.py -q
```

Expected: FAIL because settings router is missing.

- [ ] **Step 3: Implement settings modules**

Create `backend/app/features/settings/schemas.py`:

```python
from pydantic import BaseModel


class SettingsSummary(BaseModel):
    api_key_configured: bool
    default_model: str


class ApiKeyUpdate(BaseModel):
    api_key: str


class ApiKeyUpdateResult(BaseModel):
    configured: bool
```

Create `backend/app/features/settings/secrets.py`:

```python
from typing import Protocol

import keyring


SERVICE_NAME = "AskThinkReport"
API_KEY_ACCOUNT = "openai_api_key"


class SecretStore(Protocol):
    def set_api_key(self, value: str) -> None:
        raise NotImplementedError

    def get_api_key(self) -> str | None:
        raise NotImplementedError


class KeyringSecretStore:
    def set_api_key(self, value: str) -> None:
        keyring.set_password(SERVICE_NAME, API_KEY_ACCOUNT, value)

    def get_api_key(self) -> str | None:
        return keyring.get_password(SERVICE_NAME, API_KEY_ACCOUNT)


class InMemorySecretStore:
    def __init__(self) -> None:
        self.value: str | None = None

    def set_api_key(self, value: str) -> None:
        self.value = value

    def get_api_key(self) -> str | None:
        return self.value
```

Create `backend/app/features/settings/service.py`:

```python
from app.core.config import get_settings
from app.features.settings.schemas import SettingsSummary
from app.features.settings.secrets import SecretStore


class SettingsService:
    def __init__(self, secret_store: SecretStore) -> None:
        self.secret_store = secret_store

    def summary(self) -> SettingsSummary:
        return SettingsSummary(
            api_key_configured=self.secret_store.get_api_key() is not None,
            default_model=get_settings().default_model,
        )

    def update_api_key(self, api_key: str) -> bool:
        self.secret_store.set_api_key(api_key)
        return self.secret_store.get_api_key() is not None
```

Create `backend/app/features/settings/router.py`:

```python
from fastapi import APIRouter, Depends, Request

from app.features.settings.schemas import ApiKeyUpdate, ApiKeyUpdateResult, SettingsSummary
from app.features.settings.service import SettingsService

router = APIRouter(prefix="/api/settings", tags=["settings"])


def get_settings_service(request: Request) -> SettingsService:
    return request.app.state.settings_service


@router.get("", response_model=SettingsSummary)
def get_settings_summary(service: SettingsService = Depends(get_settings_service)) -> SettingsSummary:
    return service.summary()


@router.put("/api-key", response_model=ApiKeyUpdateResult)
def update_api_key(payload: ApiKeyUpdate, service: SettingsService = Depends(get_settings_service)) -> ApiKeyUpdateResult:
    configured = service.update_api_key(payload.api_key)
    return ApiKeyUpdateResult(configured=configured)
```

Modify `backend/app/main.py` so `create_app` accepts dependency injection:

```python
from fastapi import FastAPI

from app.core.config import get_settings
from app.features.settings.router import router as settings_router
from app.features.settings.secrets import KeyringSecretStore, SecretStore
from app.features.settings.service import SettingsService


def create_app(secret_store: SecretStore | None = None) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)
    app.state.settings_service = SettingsService(secret_store or KeyringSecretStore())

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    app.include_router(settings_router)
    return app


app = create_app()
```

- [ ] **Step 4: Run health and settings tests**

Run:

```bash
cd backend
uv run pytest tests/test_health.py tests/test_settings_api.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/features/settings backend/app/main.py backend/tests/test_settings_api.py
git commit -m "feat: add settings and local secret service"
```

## Task 5: Files API And Workbook Structure Extraction

**Files:**
- Create: `backend/app/features/files/schemas.py`
- Create: `backend/app/features/files/workbook_parser.py`
- Create: `backend/app/features/files/service.py`
- Create: `backend/app/features/files/router.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/db/repositories.py`
- Create: `backend/tests/test_files_api.py`

- [ ] **Step 1: Write files API test**

Create `backend/tests/test_files_api.py`:

```python
from io import BytesIO

from fastapi.testclient import TestClient
from openpyxl import Workbook

from app.features.settings.secrets import InMemorySecretStore
from app.main import create_app


def make_workbook_bytes() -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Revenue"
    sheet["A1"] = "Month"
    sheet["B1"] = "Revenue"
    sheet["A2"] = "Jan"
    sheet["B2"] = 100
    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def test_upload_excel_creates_file_version(tmp_path, monkeypatch):
    monkeypatch.setenv("ATR_APP_DATA_DIR", str(tmp_path))
    app = create_app(secret_store=InMemorySecretStore())
    client = TestClient(app)

    response = client.post(
        "/api/files",
        files={"file": ("Revenue Model.xlsx", make_workbook_bytes(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["display_name"] == "Revenue Model.xlsx"
    assert payload["latest_version"]["status"] == "uploaded"
    assert payload["latest_version"]["structure"]["sheets"][0]["name"] == "Revenue"
```

- [ ] **Step 2: Run test and verify it fails**

Run:

```bash
cd backend
uv run pytest tests/test_files_api.py -q
```

Expected: FAIL because files router is missing.

- [ ] **Step 3: Implement workbook parser**

Create `backend/app/features/files/workbook_parser.py`:

```python
from pathlib import Path
from typing import Any

from openpyxl import load_workbook


def parse_workbook_structure(path: Path) -> dict[str, Any]:
    workbook = load_workbook(path, data_only=False, read_only=False)
    sheets: list[dict[str, Any]] = []
    for sheet in workbook.worksheets:
        formulas: list[dict[str, str]] = []
        for row in sheet.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and cell.value.startswith("="):
                    formulas.append({"cell": cell.coordinate, "formula": cell.value})
        sheets.append(
            {
                "name": sheet.title,
                "max_row": sheet.max_row,
                "max_column": sheet.max_column,
                "hidden": sheet.sheet_state != "visible",
                "merged_ranges": [str(item) for item in sheet.merged_cells.ranges],
                "formulas": formulas[:200],
            }
        )
    return {
        "sheet_count": len(sheets),
        "sheets": sheets,
        "defined_names": [str(name) for name in workbook.defined_names],
    }
```

- [ ] **Step 4: Implement files schemas, service, and router**

Create `backend/app/features/files/schemas.py`:

```python
from typing import Any

from pydantic import BaseModel


class FileVersionSummary(BaseModel):
    id: str
    status: str
    structure: dict[str, Any] | None = None


class FileSummary(BaseModel):
    id: str
    display_name: str
    active: bool
    latest_version: FileVersionSummary
```

Create `backend/app/features/files/service.py`:

```python
import hashlib
import json
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.repositories import Repository
from app.features.files.schemas import FileSummary, FileVersionSummary
from app.features.files.workbook_parser import parse_workbook_structure
from app.storage.artifacts import ArtifactStore


class FileService:
    def __init__(self, session: Session, store: ArtifactStore | None = None) -> None:
        self.repo = Repository(session)
        self.store = store or ArtifactStore(get_settings().app_data_dir)

    async def upload_excel(self, upload: UploadFile) -> FileSummary:
        content = await upload.read()
        checksum = "sha256:" + hashlib.sha256(content).hexdigest()
        workspace = self.repo.ensure_default_workspace()
        file = self.repo.create_file(workspace.id, upload.filename or "workbook.xlsx")
        temp_version = self.repo.create_file_version(file.id, checksum, "")
        paths = self.store.file_version_paths(file.id, temp_version.id)
        paths.original.write_bytes(content)
        structure = parse_workbook_structure(paths.original)
        paths.structure.write_text(json.dumps(structure, indent=2))
        temp_version.original_path = str(paths.original)
        self.repo.session.commit()
        return FileSummary(
            id=file.id,
            display_name=file.display_name,
            active=file.active,
            latest_version=FileVersionSummary(id=temp_version.id, status=temp_version.status, structure=structure),
        )
```

Create `backend/app/features/files/router.py`:

```python
from fastapi import APIRouter, Depends, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.features.files.schemas import FileSummary
from app.features.files.service import FileService

router = APIRouter(prefix="/api/files", tags=["files"])


@router.post("", response_model=FileSummary)
async def upload_file(file: UploadFile, session: Session = Depends(get_db)) -> FileSummary:
    service = FileService(session)
    return await service.upload_excel(file)
```

Modify `backend/app/main.py`:

```python
from app.features.files.router import router as files_router

# inside create_app, after settings router:
app.include_router(files_router)
```

- [ ] **Step 5: Run files API test**

Run:

```bash
cd backend
uv run pytest tests/test_files_api.py -q
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/app/features/files backend/app/main.py backend/tests/test_files_api.py
git commit -m "feat: add workbook upload and structure extraction"
```

## Task 6: Ingest Job Lifecycle And Question Contracts

**Files:**
- Create: `backend/app/jobs/runner.py`
- Create: `backend/app/features/ingest/schemas.py`
- Create: `backend/app/features/ingest/service.py`
- Create: `backend/app/features/ingest/router.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/db/models.py`
- Modify: `backend/app/db/repositories.py`
- Create: `backend/tests/test_ingest_service.py`

- [ ] **Step 1: Write ingest service test**

Create `backend/tests/test_ingest_service.py`:

```python
import json

from app.ai.gateway import ModelGateway
from app.db.repositories import Repository
from app.features.ingest.service import IngestService
from app.storage.artifacts import ArtifactStore


class QuestionClient:
    def responses_create(self, **kwargs):
        return {
            "id": "response_ingest_questions",
            "model": kwargs["model"],
            "output_text": json.dumps(
                {
                    "questions": [
                        {
                            "prompt": "Confirm whether this workbook should be treated as a standalone model or part of a model family.",
                            "kind": "single_select",
                            "options": ["Standalone", "Part of a model family", "Not sure"],
                        }
                    ]
                }
            ),
        }


def test_ingest_start_creates_job_and_first_question(db_session, tmp_path):
    repo = Repository(db_session)
    workspace = repo.ensure_default_workspace()
    file = repo.create_file(workspace.id, "Rates.xlsx")
    version = repo.create_file_version(file.id, "sha256:abc", str(tmp_path / "original.xlsx"))
    service = IngestService(
        db_session,
        ArtifactStore(tmp_path),
        ModelGateway(client=QuestionClient(), default_model="gpt-test"),
    )

    job = service.start(version.id)

    assert job.status == "questions_pending"
    questions = service.list_questions(version.id)
    assert len(questions) == 1
    assert "confirm" in questions[0].prompt.lower()
```

- [ ] **Step 2: Run test and verify it fails**

Run:

```bash
cd backend
uv run pytest tests/test_ingest_service.py -q
```

Expected: FAIL because ingest service is missing.

- [ ] **Step 3: Add ingest job model**

Add to `backend/app/db/models.py`:

```python
class IngestJob(Base):
    __tablename__ = "ingest_jobs"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: new_id("ingest_job"))
    file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"))
    status: Mapped[str] = mapped_column(default="queued")
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
```

Add repository methods:

```python
from app.db.models import IngestJob, IngestQuestion

def create_ingest_job(self, file_version_id: str, status: str) -> IngestJob:
    job = IngestJob(file_version_id=file_version_id, status=status)
    self.session.add(job)
    self.session.commit()
    self.session.refresh(job)
    return job

def create_ingest_question(self, file_version_id: str, prompt: str, kind: str, options_json: str = "[]") -> IngestQuestion:
    question = IngestQuestion(file_version_id=file_version_id, prompt=prompt, kind=kind, options_json=options_json)
    self.session.add(question)
    self.session.commit()
    self.session.refresh(question)
    return question
```

- [ ] **Step 4: Implement ingest schemas and service**

Create `backend/app/features/ingest/schemas.py`:

```python
from pydantic import BaseModel


class IngestJobSummary(BaseModel):
    id: str
    file_version_id: str
    status: str
    detail: str


class IngestQuestionSummary(BaseModel):
    id: str
    prompt: str
    kind: str
    status: str


class IngestAnswerPayload(BaseModel):
    answer: str
```

Create `backend/app/features/ingest/service.py`:

```python
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.ai.prompts.registry import PromptRegistry
from app.ai.schemas import ModelRequest
from app.db.models import FileVersion, IngestQuestion
from app.db.repositories import Repository
from app.features.ingest.schemas import IngestJobSummary, IngestQuestionSummary
from app.storage.artifacts import ArtifactStore


class IngestService:
    def __init__(self, session: Session, store: ArtifactStore, gateway: ModelGateway | None = None, registry: PromptRegistry | None = None) -> None:
        self.session = session
        self.repo = Repository(session)
        self.store = store
        self.gateway = gateway or ModelGateway()
        self.registry = registry or PromptRegistry()

    def start(self, file_version_id: str) -> IngestJobSummary:
        file_version = self.session.get(FileVersion, file_version_id)
        if file_version is None:
            raise ValueError(f"Unknown file version: {file_version_id}")
        job = self.repo.create_ingest_job(file_version_id, "questions_pending")
        prompt = self.registry.get("ingest_questions", "v1")
        result = self.gateway.run(
            ModelRequest(
                prompt_key=prompt.key,
                prompt_version=prompt.version,
                input_text=f"{prompt.template}\n\nFile version id: {file_version_id}\nOriginal path: {file_version.original_path}",
            )
        )
        payload = json.loads(result.output_text)
        questions = payload.get("questions", [])
        paths = self.store.file_version_paths(file_version.file_id, file_version.id)
        paths.questions.write_text(json.dumps(questions, indent=2))
        for question in questions:
            self.repo.create_ingest_question(
                file_version_id,
                str(question["prompt"]),
                str(question["kind"]),
                json.dumps(question.get("options", [])),
            )
        return IngestJobSummary(id=job.id, file_version_id=job.file_version_id, status=job.status, detail=job.detail)

    def list_questions(self, file_version_id: str) -> list[IngestQuestionSummary]:
        questions = self.session.scalars(select(IngestQuestion).where(IngestQuestion.file_version_id == file_version_id)).all()
        return [
            IngestQuestionSummary(id=item.id, prompt=item.prompt, kind=item.kind, status=item.status)
            for item in questions
        ]
```

Create `backend/app/jobs/runner.py`:

```python
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class Job:
    id: str
    run: Callable[[], None]


class SingleLaneJobRunner:
    def __init__(self) -> None:
        self.queue: deque[Job] = deque()
        self.running = False

    def enqueue(self, job: Job) -> None:
        self.queue.append(job)

    def drain_once(self) -> None:
        if self.running or not self.queue:
            return
        self.running = True
        try:
            self.queue.popleft().run()
        finally:
            self.running = False
```

- [ ] **Step 5: Implement ingest router**

Create `backend/app/features/ingest/router.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.core.config import get_settings
from app.db.session import get_db
from app.features.ingest.schemas import IngestJobSummary, IngestQuestionSummary
from app.features.ingest.service import IngestService
from app.storage.artifacts import ArtifactStore

router = APIRouter(prefix="/api/ingest", tags=["ingest"])


def make_service(session: Session) -> IngestService:
    return IngestService(session, ArtifactStore(get_settings().app_data_dir), ModelGateway())


@router.post("/{file_version_id}/start", response_model=IngestJobSummary)
def start_ingest(file_version_id: str, session: Session = Depends(get_db)) -> IngestJobSummary:
    return make_service(session).start(file_version_id)


@router.get("/{file_version_id}/questions", response_model=list[IngestQuestionSummary])
def list_questions(file_version_id: str, session: Session = Depends(get_db)) -> list[IngestQuestionSummary]:
    return make_service(session).list_questions(file_version_id)
```

Modify `backend/app/main.py`:

```python
from app.features.ingest.router import router as ingest_router

# inside create_app:
app.include_router(ingest_router)
```

- [ ] **Step 6: Run ingest tests**

Run:

```bash
cd backend
uv run pytest tests/test_ingest_service.py -q
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/app/jobs backend/app/features/ingest backend/app/db backend/app/main.py backend/tests/test_ingest_service.py
git commit -m "feat: add ingest job lifecycle"
```

## Task 7: Reporting Run Lifecycle And Versioned Artifacts

**Files:**
- Create: `backend/app/features/reporting/schemas.py`
- Create: `backend/app/features/reporting/service.py`
- Create: `backend/app/features/reporting/router.py`
- Create: `backend/app/features/chats/schemas.py`
- Create: `backend/app/features/chats/service.py`
- Create: `backend/app/features/chats/router.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/db/repositories.py`
- Create: `backend/tests/test_reporting_service.py`

- [ ] **Step 1: Write reporting service test**

Create `backend/tests/test_reporting_service.py`:

```python
import json

from app.ai.gateway import ModelGateway
from app.db.repositories import Repository
from app.features.reporting.service import ReportingService
from app.storage.artifacts import ArtifactStore


class ReportingClient:
    def __init__(self):
        self.calls = 0

    def responses_create(self, **kwargs):
        self.calls += 1
        if self.calls == 1:
            output = {
                "included_file_version_ids": [],
                "excluded_file_version_ids": [],
                "rationale_by_file": {},
                "missing_dependencies": [],
                "uncertainty": ["No active Excel scope yet."],
            }
        else:
            output = {
                "markdown": "# Preview\n\n## Answer first\n\nRevenue growth will be analyzed from in-scope Excel lineage.",
                "data_requests": [],
            }
        return {"id": f"response_reporting_{self.calls}", "model": kwargs["model"], "output_text": json.dumps(output)}


def test_reporting_run_creates_scope_preview_and_version(db_session, tmp_path):
    repo = Repository(db_session)
    workspace = repo.ensure_default_workspace()
    chat = repo.create_chat(workspace.id, "New report")
    service = ReportingService(
        db_session,
        ArtifactStore(tmp_path),
        ModelGateway(client=ReportingClient(), default_model="gpt-test"),
    )

    run = service.start_run(chat.id, "What is revenue growth?")
    versions = service.list_versions(run.id)

    assert run.status == "preview_ready"
    assert versions[0].kind == "preview"
    assert "Preview" in service.read_version(versions[0].id)
```

- [ ] **Step 2: Run test and verify it fails**

Run:

```bash
cd backend
uv run pytest tests/test_reporting_service.py -q
```

Expected: FAIL because reporting service and chat repository method are missing.

- [ ] **Step 3: Add repository methods**

Add to `backend/app/db/repositories.py`:

```python
from app.db.models import Chat, ReportRun, ReportVersion

def create_chat(self, workspace_id: str, title: str) -> Chat:
    chat = Chat(workspace_id=workspace_id, title=title)
    self.session.add(chat)
    self.session.commit()
    self.session.refresh(chat)
    return chat

def create_report_run(self, chat_id: str, question: str, status: str) -> ReportRun:
    run = ReportRun(chat_id=chat_id, question=question, status=status)
    self.session.add(run)
    self.session.commit()
    self.session.refresh(run)
    return run

def create_report_version(self, run_id: str, kind: str, path: str) -> ReportVersion:
    version = ReportVersion(run_id=run_id, kind=kind, path=path)
    self.session.add(version)
    self.session.commit()
    self.session.refresh(version)
    return version
```

- [ ] **Step 4: Implement reporting schemas and service**

Create `backend/app/features/reporting/schemas.py`:

```python
from pydantic import BaseModel


class ReportRunSummary(BaseModel):
    id: str
    chat_id: str
    question: str
    status: str


class ReportVersionSummary(BaseModel):
    id: str
    run_id: str
    kind: str
    path: str
```

Create `backend/app/features/reporting/service.py`:

```python
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.ai.prompts.registry import PromptRegistry
from app.ai.schemas import ModelRequest
from app.db.models import ReportVersion
from app.db.repositories import Repository
from app.features.reporting.schemas import ReportRunSummary, ReportVersionSummary
from app.storage.artifacts import ArtifactStore


class ReportingService:
    def __init__(self, session: Session, store: ArtifactStore, gateway: ModelGateway | None = None, registry: PromptRegistry | None = None) -> None:
        self.session = session
        self.repo = Repository(session)
        self.store = store
        self.gateway = gateway or ModelGateway()
        self.registry = registry or PromptRegistry()

    def start_run(self, chat_id: str, question: str) -> ReportRunSummary:
        run = self.repo.create_report_run(chat_id, question, "preview_ready")
        paths = self.store.run_paths(run.id)
        scope_prompt = self.registry.get("scope_finder", "v1")
        scope_result = self.gateway.run(
            ModelRequest(
                prompt_key=scope_prompt.key,
                prompt_version=scope_prompt.version,
                input_text=f"{scope_prompt.template}\n\nUser question: {question}",
            )
        )
        scope_payload = json.loads(scope_result.output_text)
        paths.scope.write_text(json.dumps(scope_payload, indent=2))

        preview_prompt = self.registry.get("report_preview", "v1")
        preview_result = self.gateway.run(
            ModelRequest(
                prompt_key=preview_prompt.key,
                prompt_version=preview_prompt.version,
                input_text=f"{preview_prompt.template}\n\nUser question: {question}\nScope JSON: {json.dumps(scope_payload)}",
            )
        )
        preview_payload = json.loads(preview_result.output_text)
        paths.exchange.write_text(json.dumps({"data_requests": preview_payload.get("data_requests", []), "analysis_results": []}, indent=2))
        paths.status.write_text("# Reporting Run Status\n\n- Scope finder complete\n- Preview ready\n- Analysis pending\n")
        preview = str(preview_payload["markdown"])
        paths.preview.write_text(preview)
        version_path = paths.versions_dir / "preview_v1.md"
        version_path.write_text(preview)
        self.repo.create_report_version(run.id, "preview", str(version_path))
        return ReportRunSummary(id=run.id, chat_id=run.chat_id, question=run.question, status=run.status)

    def list_versions(self, run_id: str) -> list[ReportVersionSummary]:
        versions = self.session.scalars(select(ReportVersion).where(ReportVersion.run_id == run_id)).all()
        return [ReportVersionSummary(id=item.id, run_id=item.run_id, kind=item.kind, path=item.path) for item in versions]

    def read_version(self, version_id: str) -> str:
        version = self.session.get(ReportVersion, version_id)
        if version is None:
            raise ValueError(f"Unknown report version: {version_id}")
        return open(version.path).read()
```

- [ ] **Step 5: Implement chat and reporting routers**

Create `backend/app/features/chats/schemas.py`:

```python
from pydantic import BaseModel


class ChatSummary(BaseModel):
    id: str
    title: str


class ChatCreate(BaseModel):
    title: str = "New chat"
```

Create `backend/app/features/chats/service.py`:

```python
from sqlalchemy.orm import Session

from app.db.repositories import Repository
from app.features.chats.schemas import ChatSummary


class ChatService:
    def __init__(self, session: Session) -> None:
        self.repo = Repository(session)

    def create_chat(self, title: str) -> ChatSummary:
        workspace = self.repo.ensure_default_workspace()
        chat = self.repo.create_chat(workspace.id, title)
        return ChatSummary(id=chat.id, title=chat.title)
```

Create `backend/app/features/chats/router.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.features.chats.schemas import ChatCreate, ChatSummary
from app.features.chats.service import ChatService

router = APIRouter(prefix="/api/chats", tags=["chats"])


@router.post("", response_model=ChatSummary)
def create_chat(payload: ChatCreate, session: Session = Depends(get_db)) -> ChatSummary:
    return ChatService(session).create_chat(payload.title)
```

Create `backend/app/features/reporting/router.py`:

```python
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.core.config import get_settings
from app.db.session import get_db
from app.features.reporting.schemas import ReportRunSummary, ReportVersionSummary
from app.features.reporting.service import ReportingService
from app.storage.artifacts import ArtifactStore

router = APIRouter(prefix="/api/reports", tags=["reports"])


class ReportRunCreate(BaseModel):
    chat_id: str
    question: str


def make_service(session: Session) -> ReportingService:
    return ReportingService(session, ArtifactStore(get_settings().app_data_dir), ModelGateway())


@router.post("/runs", response_model=ReportRunSummary)
def create_run(payload: ReportRunCreate, session: Session = Depends(get_db)) -> ReportRunSummary:
    return make_service(session).start_run(payload.chat_id, payload.question)


@router.get("/runs/{run_id}/versions", response_model=list[ReportVersionSummary])
def list_versions(run_id: str, session: Session = Depends(get_db)) -> list[ReportVersionSummary]:
    return make_service(session).list_versions(run_id)


@router.get("/versions/{version_id}/markdown")
def read_version(version_id: str, session: Session = Depends(get_db)) -> dict[str, str]:
    return {"markdown": make_service(session).read_version(version_id)}
```

Modify `backend/app/main.py`:

```python
from app.features.chats.router import router as chats_router
from app.features.reporting.router import router as reports_router

# inside create_app:
app.include_router(chats_router)
app.include_router(reports_router)
```

- [ ] **Step 6: Run reporting tests**

Run:

```bash
cd backend
uv run pytest tests/test_reporting_service.py -q
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/app/features/chats backend/app/features/reporting backend/app/db backend/app/main.py backend/tests/test_reporting_service.py
git commit -m "feat: add chat and reporting run lifecycle"
```

## Task 8: Frontend Bootstrap And Shared API Layer

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/index.html`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/App.test.tsx`
- Create: `frontend/src/styles.css`
- Create: `frontend/src/shared/api/client.ts`
- Create: `frontend/src/shared/api/types.ts`

- [ ] **Step 1: Write frontend shell test**

Create `frontend/src/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("App", () => {
  it("renders the local reporting workspace", () => {
    render(<App />);

    expect(screen.getByText("Ask Think Report")).toBeInTheDocument();
    expect(screen.getByText("Chats")).toBeInTheDocument();
    expect(screen.getByText("Excels")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run frontend test and verify it fails**

Run:

```bash
cd frontend
npm test -- --run src/App.test.tsx
```

Expected: FAIL before package files and `App` exist.

- [ ] **Step 3: Add frontend package and config files**

Create `frontend/package.json`:

```json
{
  "name": "ask-think-report-frontend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc && vite build",
    "test": "vitest",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^4.3.3",
    "lucide-react": "^0.468.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-markdown": "^9.0.1"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^25.0.1",
    "typescript": "^5.6.3",
    "vite": "^6.0.0",
    "vitest": "^2.1.5"
  }
}
```

Create `frontend/index.html`:

```html
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
```

Create `frontend/vite.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000"
    }
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/testSetup.ts"
  }
});
```

Create `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `frontend/tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

Create `frontend/src/testSetup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 4: Add shared API types and shell**

Create `frontend/src/shared/api/types.ts`:

```ts
export type FileVersionSummary = {
  id: string;
  status: string;
  structure?: unknown;
};

export type FileSummary = {
  id: string;
  display_name: string;
  active: boolean;
  latest_version: FileVersionSummary;
};

export type ChatSummary = {
  id: string;
  title: string;
};

export type ReportRunSummary = {
  id: string;
  chat_id: string;
  question: string;
  status: string;
};
```

Create `frontend/src/shared/api/client.ts`:

```ts
export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`GET ${path} failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : JSON.stringify(body ?? {})
  });
  if (!response.ok) {
    throw new Error(`POST ${path} failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}
```

Create `frontend/src/App.tsx`:

```tsx
import "./styles.css";

export function App() {
  return (
    <main className="app-shell">
      <aside className="left-rail" aria-label="Workspace navigation">
        <header className="brand">Ask Think Report</header>
        <nav className="tabs" aria-label="Left rail tabs">
          <button className="tab tab-active">Chats</button>
          <button className="tab">Excels</button>
        </nav>
      </aside>
      <section className="chat-pane" aria-label="Chat workspace">
        <div className="chat-topbar">
          <h1>Analysis chat</h1>
          <button className="primary-button">New chat</button>
        </div>
      </section>
    </main>
  );
}
```

Create `frontend/src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

Create `frontend/src/styles.css`:

```css
:root {
  color: #172033;
  background: #f6f8fb;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

body {
  margin: 0;
}

button {
  font: inherit;
}

.app-shell {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  min-height: 100vh;
}

.left-rail {
  background: #ffffff;
  border-right: 1px solid #d9e0ea;
  display: flex;
  flex-direction: column;
}

.brand {
  font-weight: 760;
  padding: 18px 16px;
  border-bottom: 1px solid #edf1f6;
}

.tabs {
  display: flex;
  gap: 6px;
  padding: 12px;
}

.tab,
.primary-button {
  border: 1px solid #cfd8e6;
  border-radius: 8px;
  background: #ffffff;
  color: #172033;
  padding: 8px 10px;
}

.tab-active,
.primary-button {
  background: #1d4ed8;
  color: #ffffff;
  border-color: #1d4ed8;
}

.chat-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chat-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #d9e0ea;
  background: #fbfcfe;
}

.chat-topbar h1 {
  font-size: 18px;
  margin: 0;
}
```

- [ ] **Step 5: Run frontend test**

Run:

```bash
cd frontend
npm install
npm test -- --run src/App.test.tsx
```

Expected: PASS. If network access blocks `npm install`, rerun with approved network access.

- [ ] **Step 6: Commit**

```bash
git add frontend
git commit -m "chore: scaffold frontend shell"
```

## Task 9: Left Rail Feature Modules

**Files:**
- Create: `frontend/src/shared/ui/Tabs.tsx`
- Create: `frontend/src/shared/ui/StatusBadge.tsx`
- Create: `frontend/src/features/leftRail/LeftRail.tsx`
- Create: `frontend/src/features/leftRail/leftRail.css`
- Create: `frontend/src/features/leftRail/chatsTab/ChatsTab.tsx`
- Create: `frontend/src/features/leftRail/chatsTab/ChatsTab.test.tsx`
- Create: `frontend/src/features/leftRail/excelsTab/ExcelsTab.tsx`
- Create: `frontend/src/features/leftRail/excelsTab/ExcelsTab.test.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Write Chats tab test**

Create `frontend/src/features/leftRail/chatsTab/ChatsTab.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChatsTab } from "./ChatsTab";

describe("ChatsTab", () => {
  it("shows chat status badges", () => {
    render(<ChatsTab chats={[{ id: "chat_1", title: "Revenue growth", status: "analysis" }]} selectedChatId="chat_1" onSelect={() => {}} />);

    expect(screen.getByText("Revenue growth")).toBeInTheDocument();
    expect(screen.getByText("analysis")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Write Excels tab test**

Create `frontend/src/features/leftRail/excelsTab/ExcelsTab.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ExcelsTab } from "./ExcelsTab";

describe("ExcelsTab", () => {
  it("toggles active files and shows scoped files", async () => {
    const onToggle = vi.fn();
    render(
      <ExcelsTab
        files={[{ id: "file_1", name: "Rates.xlsx", active: true, status: "active", inScope: true }]}
        onToggle={onToggle}
        onUploadClick={() => {}}
      />
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "Rates.xlsx" }));

    expect(screen.getByText("in scope")).toBeInTheDocument();
    expect(onToggle).toHaveBeenCalledWith("file_1", false);
  });
});
```

- [ ] **Step 3: Implement shared UI and left rail modules**

Create `frontend/src/shared/ui/StatusBadge.tsx`:

```tsx
export function StatusBadge({ label }: { label: string }) {
  return <span className="status-badge">{label}</span>;
}
```

Create `frontend/src/shared/ui/Tabs.tsx`:

```tsx
export type TabItem<T extends string> = { id: T; label: string };

export function Tabs<T extends string>({ items, value, onChange }: { items: TabItem<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button key={item.id} className={`tab ${item.id === value ? "tab-active" : ""}`} role="tab" aria-selected={item.id === value} onClick={() => onChange(item.id)}>
          {item.label}
        </button>
      ))}
    </div>
  );
}
```

Create `frontend/src/features/leftRail/chatsTab/ChatsTab.tsx`:

```tsx
import { StatusBadge } from "../../../shared/ui/StatusBadge";

type ChatRow = {
  id: string;
  title: string;
  status: string;
};

export function ChatsTab({ chats, selectedChatId, onSelect }: { chats: ChatRow[]; selectedChatId?: string; onSelect: (id: string) => void }) {
  return (
    <div className="left-list">
      {chats.map((chat) => (
        <button key={chat.id} className={`left-row ${chat.id === selectedChatId ? "left-row-selected" : ""}`} onClick={() => onSelect(chat.id)}>
          <span>{chat.title}</span>
          <StatusBadge label={chat.status} />
        </button>
      ))}
    </div>
  );
}
```

Create `frontend/src/features/leftRail/excelsTab/ExcelsTab.tsx`:

```tsx
import { Plus } from "lucide-react";

type ExcelRow = {
  id: string;
  name: string;
  active: boolean;
  status: string;
  inScope: boolean;
};

export function ExcelsTab({ files, onToggle, onUploadClick }: { files: ExcelRow[]; onToggle: (id: string, active: boolean) => void; onUploadClick: () => void }) {
  return (
    <div className="excels-tab">
      <div className="left-list">
        {files.map((file) => (
          <label key={file.id} className={`excel-row ${file.inScope ? "excel-row-scope" : ""}`}>
            <input type="checkbox" checked={file.active} aria-label={file.name} onChange={(event) => onToggle(file.id, event.target.checked)} />
            <span>{file.name}</span>
            <span className="excel-status">{file.inScope ? "in scope" : file.status}</span>
          </label>
        ))}
      </div>
      <button className="upload-circle" aria-label="Upload Excel" onClick={onUploadClick}>
        <Plus size={20} />
      </button>
    </div>
  );
}
```

Create `frontend/src/features/leftRail/LeftRail.tsx`:

```tsx
import { useState } from "react";

import { Tabs } from "../../shared/ui/Tabs";
import { ChatsTab } from "./chatsTab/ChatsTab";
import { ExcelsTab } from "./excelsTab/ExcelsTab";
import "./leftRail.css";

type LeftTab = "chats" | "excels";

export function LeftRail() {
  const [tab, setTab] = useState<LeftTab>("chats");
  return (
    <aside className="left-rail" aria-label="Workspace navigation">
      <header className="brand">Ask Think Report</header>
      <Tabs<LeftTab> items={[{ id: "chats", label: "Chats" }, { id: "excels", label: "Excels" }]} value={tab} onChange={setTab} />
      {tab === "chats" ? (
        <ChatsTab chats={[{ id: "chat_1", title: "Revenue growth", status: "draft" }]} selectedChatId="chat_1" onSelect={() => {}} />
      ) : (
        <ExcelsTab files={[{ id: "file_1", name: "Rates.xlsx", active: true, status: "active", inScope: true }]} onToggle={() => {}} onUploadClick={() => {}} />
      )}
    </aside>
  );
}
```

Create `frontend/src/features/leftRail/leftRail.css`:

```css
.left-list {
  display: grid;
  gap: 6px;
  padding: 8px 12px;
}

.left-row,
.excel-row {
  align-items: center;
  border: 0;
  border-radius: 8px;
  background: #ffffff;
  color: #172033;
  display: grid;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr) auto;
  min-height: 40px;
  padding: 8px;
  text-align: left;
}

.left-row-selected,
.excel-row-scope {
  background: #eaf2ff;
}

.status-badge,
.excel-status {
  color: #526071;
  font-size: 12px;
}

.excels-tab {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.upload-circle {
  align-items: center;
  align-self: flex-end;
  background: #172033;
  border: 0;
  border-radius: 50%;
  color: #ffffff;
  display: inline-flex;
  height: 40px;
  justify-content: center;
  margin: auto 12px 12px;
  width: 40px;
}
```

Replace `frontend/src/App.tsx` with:

```tsx
import { LeftRail } from "./features/leftRail/LeftRail";
import "./styles.css";

export function App() {
  return (
    <main className="app-shell">
      <LeftRail />
      <section className="chat-pane" aria-label="Chat workspace">
        <div className="chat-topbar">
          <h1>Analysis chat</h1>
          <button className="primary-button">New chat</button>
        </div>
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Run left rail tests**

Run:

```bash
cd frontend
npm test -- --run src/features/leftRail
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/leftRail frontend/src/shared/ui frontend/src/App.tsx
git commit -m "feat: add modular left rail tabs"
```

## Task 10: Chat, Report Drawer, Ingest, And Settings Screens

**Files:**
- Create: `frontend/src/shared/hooks/usePolling.ts`
- Create: `frontend/src/features/chat/ChatWorkspace.tsx`
- Create: `frontend/src/features/chat/ChatComposer.tsx`
- Create: `frontend/src/features/chat/RunProgress.tsx`
- Create: `frontend/src/features/chat/ChatWorkspace.test.tsx`
- Create: `frontend/src/features/reportDrawer/ReportDrawer.tsx`
- Create: `frontend/src/features/reportDrawer/ReportMarkdown.tsx`
- Create: `frontend/src/features/reportDrawer/ReportVersionPicker.tsx`
- Create: `frontend/src/features/reportDrawer/ReportDrawer.test.tsx`
- Create: `frontend/src/features/ingest/IngestScreen.tsx`
- Create: `frontend/src/features/ingest/IngestQuestions.tsx`
- Create: `frontend/src/features/ingest/IngestScreen.test.tsx`
- Create: `frontend/src/features/settings/SettingsScreen.tsx`
- Create: `frontend/src/features/settings/SettingsScreen.test.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/styles.css`

- [ ] **Step 1: Write screen smoke tests**

Create `frontend/src/features/chat/ChatWorkspace.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChatWorkspace } from "./ChatWorkspace";

describe("ChatWorkspace", () => {
  it("shows progress stages and new chat action", () => {
    render(<ChatWorkspace onOpenReport={() => {}} />);

    expect(screen.getByText("New chat")).toBeInTheDocument();
    expect(screen.getByText("Scope")).toBeInTheDocument();
    expect(screen.getByText("Analysis")).toBeInTheDocument();
  });
});
```

Create `frontend/src/features/reportDrawer/ReportDrawer.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReportDrawer } from "./ReportDrawer";

describe("ReportDrawer", () => {
  it("renders preview markdown and version picker", () => {
    render(<ReportDrawer open markdown={"# Preview\n\nAnswer first."} versions={[{ id: "v1", label: "Preview v1" }]} selectedVersionId="v1" onSelectVersion={() => {}} />);

    expect(screen.getByText("Preview v1")).toBeInTheDocument();
    expect(screen.getByText("Answer first.")).toBeInTheDocument();
  });
});
```

Create `frontend/src/features/ingest/IngestScreen.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { IngestScreen } from "./IngestScreen";

describe("IngestScreen", () => {
  it("shows lineage and question workflow", () => {
    render(<IngestScreen />);

    expect(screen.getByText("Workbook grounding")).toBeInTheDocument();
    expect(screen.getByText("Questions")).toBeInTheDocument();
  });
});
```

Create `frontend/src/features/settings/SettingsScreen.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SettingsScreen } from "./SettingsScreen";

describe("SettingsScreen", () => {
  it("shows API key and model configuration", () => {
    render(<SettingsScreen />);

    expect(screen.getByLabelText("OpenAI API key")).toBeInTheDocument();
    expect(screen.getByText("Test model connection")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Implement polling hook and chat screen**

Create `frontend/src/shared/hooks/usePolling.ts`:

```ts
import { useEffect, useState } from "react";

export function usePolling<T>(load: () => Promise<T>, intervalMs: number, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    async function tick() {
      try {
        const value = await load();
        if (!cancelled) setData(value);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Polling failed");
      }
    }
    void tick();
    const timer = window.setInterval(tick, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, intervalMs, load]);

  return { data, error };
}
```

Create `frontend/src/features/chat/RunProgress.tsx`:

```tsx
const stages = ["Scope", "Preview", "Analysis", "Finalization", "Reflection"];

export function RunProgress() {
  return (
    <div className="run-progress" aria-label="Report run progress">
      {stages.map((stage) => (
        <span key={stage} className="progress-chip">{stage}</span>
      ))}
    </div>
  );
}
```

Create `frontend/src/features/chat/ChatComposer.tsx`:

```tsx
export function ChatComposer() {
  return (
    <form className="chat-composer">
      <textarea aria-label="Ask for a report" placeholder="Ask for a report grounded in active Excels..." />
      <button type="submit" className="primary-button">Send</button>
    </form>
  );
}
```

Create `frontend/src/features/chat/ChatWorkspace.tsx`:

```tsx
import { ChatComposer } from "./ChatComposer";
import { RunProgress } from "./RunProgress";

export function ChatWorkspace({ onOpenReport }: { onOpenReport: () => void }) {
  return (
    <section className="chat-pane" aria-label="Chat workspace">
      <div className="chat-topbar">
        <h1>Analysis chat</h1>
        <button className="primary-button">New chat</button>
      </div>
      <RunProgress />
      <div className="chat-messages">
        <article className="assistant-message">
          Ask a question and I will scope the relevant Excels, draft a preview, run analysis, and finalize a sourced report.
        </article>
        <button className="report-link" onClick={onOpenReport}>Open latest report</button>
      </div>
      <ChatComposer />
    </section>
  );
}
```

- [ ] **Step 3: Implement report drawer**

Create `frontend/src/features/reportDrawer/ReportVersionPicker.tsx`:

```tsx
export type ReportVersionOption = {
  id: string;
  label: string;
};

export function ReportVersionPicker({ versions, selectedVersionId, onSelectVersion }: { versions: ReportVersionOption[]; selectedVersionId: string; onSelectVersion: (id: string) => void }) {
  return (
    <select aria-label="Report version" value={selectedVersionId} onChange={(event) => onSelectVersion(event.target.value)}>
      {versions.map((version) => (
        <option key={version.id} value={version.id}>{version.label}</option>
      ))}
    </select>
  );
}
```

Create `frontend/src/features/reportDrawer/ReportMarkdown.tsx`:

```tsx
import ReactMarkdown from "react-markdown";

export function ReportMarkdown({ markdown }: { markdown: string }) {
  return <ReactMarkdown>{markdown}</ReactMarkdown>;
}
```

Create `frontend/src/features/reportDrawer/ReportDrawer.tsx`:

```tsx
import { ReportMarkdown } from "./ReportMarkdown";
import { ReportVersionOption, ReportVersionPicker } from "./ReportVersionPicker";

export function ReportDrawer({ open, markdown, versions, selectedVersionId, onSelectVersion }: { open: boolean; markdown: string; versions: ReportVersionOption[]; selectedVersionId: string; onSelectVersion: (id: string) => void }) {
  if (!open) return null;
  return (
    <aside className="report-drawer" aria-label="Report drawer">
      <div className="report-drawer-header">
        <strong>Report</strong>
        <ReportVersionPicker versions={versions} selectedVersionId={selectedVersionId} onSelectVersion={onSelectVersion} />
      </div>
      <ReportMarkdown markdown={markdown} />
    </aside>
  );
}
```

- [ ] **Step 4: Implement ingest and settings screens**

Create `frontend/src/features/ingest/IngestQuestions.tsx`:

```tsx
export function IngestQuestions() {
  return (
    <section>
      <h2>Questions</h2>
      <label>
        Confirm workbook role
        <textarea aria-label="Confirm workbook role" />
      </label>
    </section>
  );
}
```

Create `frontend/src/features/ingest/IngestScreen.tsx`:

```tsx
import { IngestQuestions } from "./IngestQuestions";

export function IngestScreen() {
  return (
    <section className="workflow-screen">
      <h1>Workbook grounding</h1>
      <ol>
        <li>File saved</li>
        <li>Structure extracted</li>
        <li>Lineage in progress</li>
      </ol>
      <IngestQuestions />
    </section>
  );
}
```

Create `frontend/src/features/settings/SettingsScreen.tsx`:

```tsx
export function SettingsScreen() {
  return (
    <section className="workflow-screen">
      <h1>Settings</h1>
      <label>
        OpenAI API key
        <input aria-label="OpenAI API key" type="password" />
      </label>
      <label>
        Default model
        <input aria-label="Default model" defaultValue="gpt-4.1" />
      </label>
      <button className="primary-button">Test model connection</button>
    </section>
  );
}
```

- [ ] **Step 5: Wire screens into App**

Modify `frontend/src/App.tsx`:

```tsx
import { useState } from "react";

import { ChatWorkspace } from "./features/chat/ChatWorkspace";
import { LeftRail } from "./features/leftRail/LeftRail";
import { ReportDrawer } from "./features/reportDrawer/ReportDrawer";
import "./styles.css";

export function App() {
  const [reportOpen, setReportOpen] = useState(false);
  return (
    <main className="app-shell">
      <LeftRail />
      <ChatWorkspace onOpenReport={() => setReportOpen(true)} />
      <ReportDrawer
        open={reportOpen}
        markdown={"# Preview\n\nAnswer first.\n\n![Example chart source](https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80)"}
        versions={[{ id: "preview_v1", label: "Preview v1" }]}
        selectedVersionId="preview_v1"
        onSelectVersion={() => {}}
      />
    </main>
  );
}
```

Add this CSS for drawer, composer, progress, and workflow screens to `frontend/src/styles.css`:

```css
.run-progress {
  display: flex;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid #e4e9f1;
}

.progress-chip {
  background: #eef3fb;
  border-radius: 999px;
  color: #526071;
  font-size: 12px;
  padding: 5px 9px;
}

.chat-messages {
  display: grid;
  gap: 14px;
  flex: 1;
  align-content: end;
  padding: 20px;
}

.assistant-message {
  background: #ffffff;
  border: 1px solid #d9e0ea;
  border-radius: 8px;
  max-width: 680px;
  padding: 14px;
}

.report-link {
  justify-self: start;
  background: transparent;
  border: 0;
  color: #1d4ed8;
  padding: 0;
}

.chat-composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  padding: 16px 20px;
  border-top: 1px solid #d9e0ea;
  background: #ffffff;
}

.chat-composer textarea {
  border: 1px solid #cfd8e6;
  border-radius: 8px;
  min-height: 44px;
  padding: 10px;
  resize: vertical;
}

.report-drawer {
  position: fixed;
  top: 56px;
  right: 18px;
  bottom: 18px;
  width: min(420px, calc(100vw - 36px));
  overflow: auto;
  background: #ffffff;
  border: 1px solid #d9e0ea;
  border-radius: 10px;
  box-shadow: 0 18px 45px rgba(15, 23, 42, 0.18);
  padding: 16px;
}

.report-drawer-header {
  align-items: center;
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.workflow-screen {
  display: grid;
  gap: 16px;
  padding: 24px;
}

.workflow-screen label {
  display: grid;
  gap: 6px;
}
```

- [ ] **Step 6: Run frontend screen tests**

Run:

```bash
cd frontend
npm test -- --run src/features
npm run lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add frontend/src
git commit -m "feat: add primary prototype screens"
```

## Task 11: Backend Full Test Pass And API Contract Smoke

**Files:**
- Modify: `backend/app/main.py`
- Create: `backend/tests/test_api_contract_smoke.py`

- [ ] **Step 1: Write API smoke test**

Create `backend/tests/test_api_contract_smoke.py`:

```python
from fastapi.testclient import TestClient

from app.features.settings.secrets import InMemorySecretStore
from app.main import create_app


def test_registered_routes_are_available():
    client = TestClient(create_app(secret_store=InMemorySecretStore()))

    assert client.get("/api/health").status_code == 200
    assert client.get("/api/settings").status_code == 200
    assert client.post("/api/chats", json={"title": "Smoke"}).status_code == 200
```

- [ ] **Step 2: Run backend full tests**

Run:

```bash
cd backend
uv run pytest -q
```

Expected: PASS.

- [ ] **Step 3: Start backend locally**

Run:

```bash
cd backend
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Expected: server starts and `/api/health` returns `{"status":"ok","app":"AskThinkReport"}`.

- [ ] **Step 4: Commit**

```bash
git add backend/tests/test_api_contract_smoke.py backend/app/main.py
git commit -m "test: add backend api contract smoke"
```

## Task 12: Frontend Build, Browser Verification, And Handoff Notes

**Files:**
- Create: `README.md`
- Create: `docs/development.md`

- [ ] **Step 1: Write developer run docs**

Create `README.md`:

```markdown
# Ask Think Report

Local-first reporting prototype for messy Excel models.

## Run locally

Backend:

```bash
cd backend
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL printed by Vite.
```

Create `docs/development.md`:

```markdown
# Development Notes

## Architecture

The backend is split by feature under `backend/app/features`. Shared infrastructure lives under `backend/app/db`, `backend/app/storage`, `backend/app/jobs`, and `backend/app/ai`.

The frontend is split by feature under `frontend/src/features`. Shared API, hooks, and UI primitives live under `frontend/src/shared`.

## Agent Boundaries

- Left rail Chats tab: `frontend/src/features/leftRail/chatsTab`
- Left rail Excels tab: `frontend/src/features/leftRail/excelsTab`
- Ingest backend: `backend/app/features/ingest`
- Files backend: `backend/app/features/files`
- Reporting backend: `backend/app/features/reporting`
- Prompt system: `backend/app/ai/prompts`

Agents should modify shared folders only when changing a shared contract.
```

- [ ] **Step 2: Run frontend build**

Run:

```bash
cd frontend
npm run build
```

Expected: PASS.

- [ ] **Step 3: Verify in browser**

Run backend and frontend dev servers, open the Vite URL in the Browser plugin, and verify:

- left rail shows Chats and Excels tabs
- Excels tab has checkbox rows and circular upload button
- chat pane has New chat and report progress stages
- report drawer opens from the chat affordance
- report drawer renders Markdown and image URLs
- settings screen exists in code and test coverage
- ingest screen exists in code and test coverage

- [ ] **Step 4: Commit**

```bash
git add README.md docs/development.md
git commit -m "docs: add local development handoff"
```

## Final Verification

Run:

```bash
cd backend
uv run pytest -q
cd ../frontend
npm test -- --run
npm run build
git status --short
```

Expected:

- backend tests pass
- frontend tests pass
- frontend build passes
- git status is clean after final commit

## Follow-On Plans After Scaffold

After this scaffold is running, create separate plans for:

- production-grade ingest lineage prompts and workbook parsing beyond `openpyxl` basics
- real report orchestration with concurrent preview and analysis workers
- Vega-Lite visual rendering and visual artifact lifecycle
- dependency reconciliation across workbook versions
- prompt eval harness and A/B variant registry
- app packaging and local credential hardening
