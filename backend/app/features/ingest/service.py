import json
from typing import Any

from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.ai.parsers import parse_prompt_output
from app.ai.prompts.registry import PromptRegistry
from app.ai.schemas import ModelRequest
from app.core.config import Settings
from app.db.repositories import Repository
from app.features.ingest.schemas import IngestJobSummary, IngestQuestionSummary
from app.jobs.runner import SingleLaneJobRunner
from app.storage.artifacts import ArtifactStore


class IngestService:
    def __init__(
        self,
        *,
        session: Session,
        artifact_store: ArtifactStore,
        gateway: ModelGateway,
        settings: Settings,
        prompt_registry: PromptRegistry | None = None,
        runner: SingleLaneJobRunner | None = None,
    ) -> None:
        self.repo = Repository(session)
        self.artifact_store = artifact_store
        self.gateway = gateway
        self.settings = settings
        self.prompt_registry = prompt_registry or PromptRegistry.default()
        self.runner = runner or SingleLaneJobRunner()

    def start(self, *, file_version_id: str) -> IngestJobSummary:
        return self.runner.run(lambda: self._run(file_version_id=file_version_id))

    def _run(self, *, file_version_id: str) -> IngestJobSummary:
        file_version = self.repo.get_file_version(file_version_id)
        if file_version is None:
            raise ValueError("File version not found")
        job = self.repo.create_ingest_job(file_version_id=file_version_id, status="running")
        try:
            prompt = self.prompt_registry.get("ingest_questions", "v1")
            paths = self.artifact_store.file_version_paths(file_version.file_id, file_version.id)
            structure = {}
            if paths.structure.exists():
                structure = json.loads(paths.structure.read_text(encoding="utf-8"))
            result = self.gateway.generate(
                ModelRequest(
                    model=self.settings.openai_model,
                    instructions=prompt.template,
                    input=json.dumps(
                        {
                            "file_version_id": file_version.id,
                            "original_filename": file_version.original_filename,
                            "checksum": file_version.checksum,
                            "structure_artifact_path": paths.structure.relative_to(self.artifact_store.root).as_posix(),
                            "workbook_structure": structure,
                        }
                    ),
                    model_settings=prompt.model_settings,
                )
            )
            payload = parse_prompt_output(prompt.output_schema, result.output_text)
            questions = payload["questions"]
            paths.questions.write_text(json.dumps(payload, indent=2), encoding="utf-8")
            self.repo.create_ingest_questions(
                file_version_id=file_version_id,
                questions=[normalize_question(question) for question in questions],
            )
            updated = self.repo.update_ingest_job(
                job,
                status="completed",
                questions_artifact_path=paths.questions.relative_to(self.artifact_store.root).as_posix(),
            )
        except Exception as error:
            self.repo.session.rollback()
            self.repo.update_ingest_job(job, status="failed", error_text=str(error))
            raise RuntimeError(str(error)) from error
        return IngestJobSummary(id=updated.id, file_version_id=updated.file_version_id, status=updated.status)

    def questions(self, *, file_version_id: str) -> list[IngestQuestionSummary]:
        return [summarize_question(row) for row in self.repo.list_ingest_questions(file_version_id=file_version_id)]

    def status(self, *, file_version_id: str) -> IngestJobSummary:
        job = self.repo.latest_ingest_job(file_version_id=file_version_id)
        if job is None:
            if self.repo.get_file_version(file_version_id) is None:
                raise ValueError("File version not found")
            raise ValueError("Ingest job not found")
        return IngestJobSummary(id=job.id, file_version_id=job.file_version_id, status=job.status)

    def answer_question(self, *, question_id: str, answer: str) -> IngestQuestionSummary:
        question = self.repo.get_ingest_question(question_id)
        if question is None:
            raise ValueError("Ingest question not found")
        answer_text = answer.strip()
        if not answer_text:
            raise ValueError("Answer cannot be empty")

        question.answer_text = answer_text
        question.status = "answered"
        try:
            self.repo.session.flush()
            self._write_answers_artifact(file_version_id=question.file_version_id)
            self.repo.session.commit()
            self.repo.session.refresh(question)
        except Exception:
            self.repo.session.rollback()
            raise
        return summarize_question(question)

    def _write_answers_artifact(self, *, file_version_id: str) -> None:
        file_version = self.repo.get_file_version(file_version_id)
        if file_version is None:
            raise ValueError("File version not found")
        rows = self.repo.list_ingest_questions(file_version_id=file_version_id)
        payload = {
            "version": 1,
            "status": "answered" if rows and all(row.status == "answered" for row in rows) else "partial",
            "file_version_id": file_version_id,
            "source_refs": [{"kind": "file_version", "id": file_version_id}],
            "answers": [
                {
                    "id": row.id,
                    "question_text": row.question_text,
                    "kind": row.kind,
                    "status": row.status,
                    "answer_text": row.answer_text,
                    "source_refs": [{"kind": "ingest_question", "id": row.id}],
                }
                for row in rows
            ],
        }
        paths = self.artifact_store.file_version_paths(file_version.file_id, file_version.id)
        paths.answers.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def normalize_question(question: dict[str, Any]) -> dict[str, str]:
    normalized = dict(question)
    options = normalized.pop("options", None)
    if options is not None:
        normalized["options_json"] = json.dumps(options)
    normalized.setdefault("kind", "free_text")
    normalized.setdefault("status", "open")
    return normalized


def summarize_question(row: Any) -> IngestQuestionSummary:
    return IngestQuestionSummary(
        id=row.id,
        file_version_id=row.file_version_id,
        question_text=row.question_text,
        kind=row.kind,
        options=json.loads(row.options_json) if row.options_json else [],
        status=row.status,
        answer_text=row.answer_text,
    )
