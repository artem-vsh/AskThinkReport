import json
from typing import Any

from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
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
            result = self.gateway.generate(
                ModelRequest(
                    model=self.settings.openai_model,
                    instructions=prompt.template,
                    input=json.dumps(
                        {
                            "file_version_id": file_version.id,
                            "original_filename": file_version.original_filename,
                            "checksum": file_version.checksum,
                        }
                    ),
                    model_settings=prompt.model_settings,
                )
            )
            payload = json.loads(result.output_text)
            questions = [normalize_question(question) for question in payload.get("questions", [])]
            payload["questions"] = questions
            self.repo.create_ingest_questions(file_version_id=file_version_id, questions=questions)
            paths = self.artifact_store.file_version_paths(file_version.file_id, file_version.id)
            paths.questions.write_text(json.dumps(payload, indent=2), encoding="utf-8")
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
        return [
            IngestQuestionSummary(
                id=row.id,
                file_version_id=row.file_version_id,
                question_text=row.question_text,
                kind=row.kind,
                options=json.loads(row.options_json) if row.options_json else [],
                status=row.status,
                answer_text=row.answer_text,
            )
            for row in self.repo.list_ingest_questions(file_version_id=file_version_id)
        ]


def normalize_question(question: dict[str, Any]) -> dict[str, str]:
    normalized = dict(question)
    options = normalized.pop("options", None)
    if options is not None:
        normalized["options_json"] = json.dumps(options)
    normalized.setdefault("kind", "free_text")
    normalized.setdefault("status", "open")
    return normalized
