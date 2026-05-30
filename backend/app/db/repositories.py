from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Chat, File, FileVersion, IngestJob, IngestQuestion, ReportRun, ReportVersion, RunEvent, Workspace


class Repository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def ensure_default_workspace(self) -> Workspace:
        existing = self.session.scalar(select(Workspace).where(Workspace.name == "Default"))
        if existing:
            return existing

        workspace = Workspace(name="Default")
        self.session.add(workspace)
        self.session.commit()
        self.session.refresh(workspace)
        return workspace

    def create_file(self, *, workspace_id: str, display_name: str) -> File:
        file = File(workspace_id=workspace_id, display_name=display_name)
        self.session.add(file)
        self.session.commit()
        self.session.refresh(file)
        return file

    def create_file_version(
        self,
        *,
        file_id: str,
        original_filename: str,
        original_path: str = "",
        checksum: str | None = None,
    ) -> FileVersion:
        version = FileVersion(
            file_id=file_id,
            original_filename=original_filename,
            original_path=original_path,
            checksum=checksum,
        )
        self.session.add(version)
        self.session.commit()
        self.session.refresh(version)
        return version

    def list_files_with_latest_versions(self) -> list[tuple[File, FileVersion | None]]:
        files = list(self.session.scalars(select(File).order_by(File.created_at.desc(), File.id.desc())))
        return [(file, self.latest_file_version(file_id=file.id)) for file in files]

    def latest_file_version(self, *, file_id: str) -> FileVersion | None:
        return self.session.scalar(
            select(FileVersion)
            .where(FileVersion.file_id == file_id)
            .order_by(FileVersion.created_at.desc(), FileVersion.id.desc())
        )

    def get_file_version(self, file_version_id: str) -> FileVersion | None:
        return self.session.get(FileVersion, file_version_id)

    def create_ingest_job(self, *, file_version_id: str, status: str = "pending") -> IngestJob:
        job = IngestJob(file_version_id=file_version_id, status=status)
        self.session.add(job)
        self.session.commit()
        self.session.refresh(job)
        return job

    def update_ingest_job(
        self,
        job: IngestJob,
        *,
        status: str,
        questions_artifact_path: str | None = None,
        error_text: str | None = None,
    ) -> IngestJob:
        job.status = status
        job.questions_artifact_path = questions_artifact_path
        job.error_text = error_text
        self.session.commit()
        self.session.refresh(job)
        return job

    def latest_ingest_job(self, *, file_version_id: str) -> IngestJob | None:
        return self.session.scalar(
            select(IngestJob)
            .where(IngestJob.file_version_id == file_version_id)
            .order_by(IngestJob.created_at.desc(), IngestJob.id.desc())
        )

    def create_ingest_questions(
        self,
        *,
        file_version_id: str,
        questions: list[dict[str, str]],
    ) -> list[IngestQuestion]:
        rows = [
            IngestQuestion(
                file_version_id=file_version_id,
                question_text=question["question_text"],
                kind=question.get("kind", "free_text"),
                options_json=question.get("options_json"),
                status=question.get("status", "open"),
            )
            for question in questions
        ]
        self.session.add_all(rows)
        self.session.commit()
        for row in rows:
            self.session.refresh(row)
        return rows

    def list_ingest_questions(self, *, file_version_id: str) -> list[IngestQuestion]:
        return list(
            self.session.scalars(
                select(IngestQuestion)
                .where(IngestQuestion.file_version_id == file_version_id)
                .order_by(IngestQuestion.created_at, IngestQuestion.id)
            )
        )

    def get_ingest_question(self, question_id: str) -> IngestQuestion | None:
        return self.session.get(IngestQuestion, question_id)

    def create_chat(self, *, workspace_id: str, title: str) -> Chat:
        chat = Chat(workspace_id=workspace_id, title=title)
        self.session.add(chat)
        self.session.commit()
        self.session.refresh(chat)
        return chat

    def list_chats(self) -> list[Chat]:
        return list(self.session.scalars(select(Chat).order_by(Chat.updated_at.desc(), Chat.id.desc())))

    def get_chat(self, chat_id: str) -> Chat | None:
        return self.session.get(Chat, chat_id)

    def create_report_run(
        self,
        *,
        workspace_id: str,
        chat_id: str,
        question: str,
        status: str,
        scope_json: str | None = None,
    ) -> ReportRun:
        run = ReportRun(
            workspace_id=workspace_id,
            chat_id=chat_id,
            question=question,
            status=status,
            scope_json=scope_json,
        )
        self.session.add(run)
        self.session.commit()
        self.session.refresh(run)
        return run

    def update_report_run(self, run: ReportRun, *, status: str, scope_json: str | None = None) -> ReportRun:
        run.status = status
        if scope_json is not None:
            run.scope_json = scope_json
        self.session.commit()
        self.session.refresh(run)
        return run

    def list_report_runs(self, *, chat_id: str) -> list[ReportRun]:
        return list(
            self.session.scalars(
                select(ReportRun)
                .where(ReportRun.chat_id == chat_id)
                .order_by(ReportRun.created_at.desc(), ReportRun.id.desc())
            )
        )

    def create_report_version(
        self,
        *,
        run_id: str,
        version: int,
        kind: str,
        path: str,
        source_refs_json: str | None = None,
        status: str,
        content_markdown: str,
    ) -> ReportVersion:
        report_version = ReportVersion(
            run_id=run_id,
            version=version,
            kind=kind,
            path=path,
            source_refs_json=source_refs_json,
            status=status,
            content_markdown=content_markdown,
        )
        self.session.add(report_version)
        self.session.commit()
        self.session.refresh(report_version)
        return report_version

    def list_report_versions(self, *, run_id: str) -> list[ReportVersion]:
        return list(
            self.session.scalars(
                select(ReportVersion)
                .where(ReportVersion.run_id == run_id)
                .order_by(ReportVersion.version)
            )
        )

    def get_report_version(self, version_id: str) -> ReportVersion | None:
        return self.session.get(ReportVersion, version_id)

    def create_run_event(
        self,
        *,
        run_id: str,
        event_type: str,
        status: str,
        payload_json: str | None = None,
    ) -> RunEvent:
        event = RunEvent(
            run_id=run_id,
            event_type=event_type,
            status=status,
            payload_json=payload_json,
        )
        self.session.add(event)
        self.session.commit()
        self.session.refresh(event)
        return event

    def create_run_lifecycle_events(
        self,
        *,
        run_id: str,
        stage_statuses: dict[str, str],
    ) -> list[RunEvent]:
        events = [
            RunEvent(run_id=run_id, event_type=stage, status=status)
            for stage, status in stage_statuses.items()
        ]
        self.session.add_all(events)
        self.session.commit()
        for event in events:
            self.session.refresh(event)
        return events
