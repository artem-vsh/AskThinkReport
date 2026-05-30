from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import File, FileVersion, RunEvent, Workspace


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
