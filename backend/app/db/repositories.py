from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import File, FileVersion, Workspace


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
        checksum: str | None = None,
    ) -> FileVersion:
        version = FileVersion(
            file_id=file_id,
            original_filename=original_filename,
            checksum=checksum,
        )
        self.session.add(version)
        self.session.commit()
        self.session.refresh(version)
        return version
