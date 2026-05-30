from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def prefix_uuid(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex}"


def utc_now() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(default=utc_now, onupdate=utc_now)


class Workspace(TimestampMixin, Base):
    __tablename__ = "workspaces"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("ws"))
    name: Mapped[str] = mapped_column(Text, nullable=False, unique=True)


class File(TimestampMixin, Base):
    __tablename__ = "files"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("file"))
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id"), nullable=False)
    display_name: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="active")


class FileVersion(TimestampMixin, Base):
    __tablename__ = "file_versions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("filever"))
    file_id: Mapped[str] = mapped_column(ForeignKey("files.id"), nullable=False)
    original_filename: Mapped[str] = mapped_column(Text, nullable=False)
    original_path: Mapped[str] = mapped_column(Text, nullable=False, default="")
    checksum: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="uploaded")


class IngestQuestion(TimestampMixin, Base):
    __tablename__ = "ingest_questions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("q"))
    file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"), nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    kind: Mapped[str] = mapped_column(Text, nullable=False, default="free_text")
    options_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="open")
    answer_text: Mapped[str | None] = mapped_column(Text, nullable=True)


class IngestJob(TimestampMixin, Base):
    __tablename__ = "ingest_jobs"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("ingestjob"))
    file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"), nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    questions_artifact_path: Mapped[str | None] = mapped_column(Text, nullable=True)
    error_text: Mapped[str | None] = mapped_column(Text, nullable=True)


class Chat(TimestampMixin, Base):
    __tablename__ = "chats"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("chat"))
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id"), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False, default="Untitled")
    status: Mapped[str] = mapped_column(Text, nullable=False, default="active")


class ReportRun(TimestampMixin, Base):
    __tablename__ = "report_runs"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("run"))
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id"), nullable=False)
    chat_id: Mapped[str | None] = mapped_column(ForeignKey("chats.id"), nullable=True)
    question: Mapped[str] = mapped_column(Text, nullable=False, default="")
    status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    scope_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class ReportVersion(TimestampMixin, Base):
    __tablename__ = "report_versions"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("reportver"))
    run_id: Mapped[str] = mapped_column(ForeignKey("report_runs.id"), nullable=False)
    version: Mapped[int] = mapped_column(nullable=False, default=1)
    kind: Mapped[str] = mapped_column(Text, nullable=False, default="preview")
    path: Mapped[str] = mapped_column(Text, nullable=False, default="")
    source_refs_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    content_markdown: Mapped[str | None] = mapped_column(Text, nullable=True)


class Artifact(TimestampMixin, Base):
    __tablename__ = "artifacts"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("artifact"))
    workspace_id: Mapped[str | None] = mapped_column(ForeignKey("workspaces.id"), nullable=True)
    run_id: Mapped[str | None] = mapped_column(ForeignKey("report_runs.id"), nullable=True)
    file_version_id: Mapped[str | None] = mapped_column(ForeignKey("file_versions.id"), nullable=True)
    parent_artifact_id: Mapped[str | None] = mapped_column(ForeignKey("artifacts.id"), nullable=True)
    version: Mapped[int] = mapped_column(nullable=False, default=1)
    path: Mapped[str] = mapped_column(Text, nullable=False)
    checksum: Mapped[str | None] = mapped_column(Text, nullable=True)
    producer: Mapped[str | None] = mapped_column(Text, nullable=True)
    producer_kind: Mapped[str] = mapped_column(Text, nullable=False, default="system")
    source_refs_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="created")


class RunEvent(TimestampMixin, Base):
    __tablename__ = "run_events"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("event"))
    run_id: Mapped[str] = mapped_column(ForeignKey("report_runs.id"), nullable=False)
    event_type: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="recorded")
    payload_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class ModelInvocation(TimestampMixin, Base):
    __tablename__ = "model_invocations"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("modelinv"))
    run_id: Mapped[str | None] = mapped_column(ForeignKey("report_runs.id"), nullable=True)
    prompt_version_id: Mapped[str | None] = mapped_column(ForeignKey("prompt_versions.id"), nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    model: Mapped[str] = mapped_column(Text, nullable=False)
    request_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    response_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class PromptVersion(TimestampMixin, Base):
    __tablename__ = "prompt_versions"
    __table_args__ = (UniqueConstraint("key", "version"),)

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("promptver"))
    key: Mapped[str] = mapped_column(Text, nullable=False)
    version: Mapped[str] = mapped_column(Text, nullable=False)
    variant_id: Mapped[str] = mapped_column(Text, nullable=False)
    response_format: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class ReportVisual(TimestampMixin, Base):
    __tablename__ = "report_visuals"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("visual"))
    run_id: Mapped[str] = mapped_column(ForeignKey("report_runs.id"), nullable=False)
    artifact_id: Mapped[str | None] = mapped_column(ForeignKey("artifacts.id"), nullable=True)
    visual_type: Mapped[str] = mapped_column(Text, nullable=False)
    version: Mapped[int] = mapped_column(nullable=False, default=1)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="planned")
    source_refs_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    spec_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class WorkbookDependency(TimestampMixin, Base):
    __tablename__ = "workbook_dependencies"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("dep"))
    source_file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"), nullable=False)
    target_file_version_id: Mapped[str | None] = mapped_column(ForeignKey("file_versions.id"), nullable=True)
    dependency_type: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="detected")
    evidence_json: Mapped[str | None] = mapped_column(Text, nullable=True)


class DependencyIssue(TimestampMixin, Base):
    __tablename__ = "dependency_issues"

    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: prefix_uuid("depissue"))
    file_version_id: Mapped[str] = mapped_column(ForeignKey("file_versions.id"), nullable=False)
    dependency_id: Mapped[str | None] = mapped_column(ForeignKey("workbook_dependencies.id"), nullable=True)
    issue_type: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="open")
    payload_json: Mapped[str | None] = mapped_column(Text, nullable=True)
