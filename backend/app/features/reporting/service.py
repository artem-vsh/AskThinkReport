import json

from sqlalchemy.orm import Session

from app.ai.gateway import ModelGateway
from app.ai.prompts.registry import PromptRegistry
from app.ai.schemas import ModelRequest
from app.core.config import Settings
from app.db.repositories import Repository
from app.features.reporting.schemas import ReportRunSummary, ReportVersionSummary
from app.storage.artifacts import ArtifactStore


class ReportingService:
    def __init__(
        self,
        *,
        session: Session,
        artifact_store: ArtifactStore,
        gateway: ModelGateway,
        settings: Settings,
        prompt_registry: PromptRegistry | None = None,
    ) -> None:
        self.repo = Repository(session)
        self.artifact_store = artifact_store
        self.gateway = gateway
        self.settings = settings
        self.prompt_registry = prompt_registry or PromptRegistry.default()

    def start_run(self, *, chat_id: str, question: str) -> ReportRunSummary:
        chat = self.repo.get_chat(chat_id)
        if chat is None:
            raise ValueError("Chat not found")
        run = self.repo.create_report_run(
            workspace_id=chat.workspace_id,
            chat_id=chat.id,
            question=question,
            status="scope_running",
        )

        try:
            scope_prompt = self.prompt_registry.get("scope_finder", "v1")
            scope_result = self.gateway.generate(
                ModelRequest(
                    model=self.settings.openai_model,
                    instructions=scope_prompt.template,
                    input=json.dumps({"chat_id": chat.id, "question": question}),
                    model_settings=scope_prompt.model_settings,
                )
            )
            scope_payload = json.loads(scope_result.output_text)
            self.repo.update_report_run(run, status="scope_ready", scope_json=json.dumps(scope_payload))

            preview_prompt = self.prompt_registry.get("report_preview", "v1")
            preview_result = self.gateway.generate(
                ModelRequest(
                    model=self.settings.openai_model,
                    instructions=preview_prompt.template,
                    input=json.dumps({"chat_id": chat.id, "question": question, "scope": scope_payload}),
                    model_settings=preview_prompt.model_settings,
                )
            )
            preview_payload = json.loads(preview_result.output_text)
            markdown = preview_payload["markdown"]
            paths = self.artifact_store.run_paths(run.id)
            version_path = paths.versions_dir / "preview_v1.md"
            paths.scope.write_text(json.dumps(scope_payload, indent=2), encoding="utf-8")
            paths.exchange.write_text(json.dumps(preview_payload.get("exchange", preview_payload), indent=2), encoding="utf-8")
            paths.status.write_text("preview_ready\n", encoding="utf-8")
            paths.preview.write_text(markdown, encoding="utf-8")
            version_path.write_text(markdown, encoding="utf-8")
            self.repo.create_report_version(
                run_id=run.id,
                version=1,
                kind="preview",
                path=version_path.relative_to(self.artifact_store.root).as_posix(),
                source_refs_json=json.dumps(preview_payload.get("source_refs", [])),
                status="preview",
                content_markdown=markdown,
            )
            updated = self.repo.update_report_run(run, status="preview_ready", scope_json=json.dumps(scope_payload))
            self.repo.create_run_lifecycle_events(
                run_id=run.id,
                stage_statuses={
                    "scope": "ready",
                    "preview": "ready",
                    "analysis": "pending",
                    "finalization": "pending",
                    "reflection": "pending",
                },
            )
        except Exception as error:
            self.repo.session.rollback()
            self.repo.update_report_run(run, status="failed")
            self.repo.create_run_event(
                run_id=run.id,
                event_type="error",
                status="failed",
                payload_json=json.dumps({"error": str(error)}),
            )
            raise RuntimeError(str(error)) from error
        return ReportRunSummary.model_validate(updated, from_attributes=True)

    def versions(self, *, run_id: str) -> list[ReportVersionSummary]:
        return [ReportVersionSummary.model_validate(row, from_attributes=True) for row in self.repo.list_report_versions(run_id=run_id)]

    def markdown(self, *, version_id: str) -> str:
        version = self.repo.get_report_version(version_id)
        if version is None:
            raise ValueError("Report version not found")
        return version.content_markdown or ""
