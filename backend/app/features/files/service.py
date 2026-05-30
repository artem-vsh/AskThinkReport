import hashlib
import json
import shutil
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import BinaryIO

from openpyxl import load_workbook
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.db.models import Artifact, DependencyIssue, File, FileVersion, IngestJob, IngestQuestion, WorkbookDependency
from app.db.repositories import Repository
from app.features.files.schemas import FileSummary, FileVersionSummary
from app.storage.artifacts import ArtifactStore


class FilesService:
    def __init__(self, *, session: Session, artifact_store: ArtifactStore) -> None:
        self.session = session
        self.artifact_store = artifact_store
        self.repo = Repository(session)

    def list_workbooks(self) -> list[FileSummary]:
        summaries = []
        for file, version in self.repo.list_files_with_latest_versions():
            if version is None:
                continue

            paths = self.artifact_store.file_version_paths(file.id, version.id)
            structure = {}
            if paths.structure.exists():
                structure = json.loads(paths.structure.read_text(encoding="utf-8"))

            summaries.append(
                FileSummary(
                    id=file.id,
                    display_name=file.display_name,
                    status=version.status,
                    latest_version=FileVersionSummary(
                        id=version.id,
                        original_filename=version.original_filename,
                        original_path=version.original_path,
                        checksum=version.checksum or "",
                    ),
                    structure=structure,
                )
            )
        return summaries

    def upload_workbook(self, *, filename: str, stream: BinaryIO) -> FileSummary:
        with NamedTemporaryFile(suffix=".xlsx", delete=False) as temporary:
            hasher = hashlib.sha256()
            while chunk := stream.read(1024 * 1024):
                hasher.update(chunk)
                temporary.write(chunk)
            temporary_path = Path(temporary.name)

        try:
            structure = extract_workbook_structure(temporary_path)
            workspace = self.repo.ensure_default_workspace()
            file = self.repo.create_file(workspace_id=workspace.id, display_name=filename)
            version = self.repo.create_file_version(
                file_id=file.id,
                original_filename=filename,
                checksum=hasher.hexdigest(),
            )
            paths = self.artifact_store.file_version_paths(file.id, version.id)
            try:
                shutil.copyfile(temporary_path, paths.original)
                paths.structure.write_text(json.dumps(structure, indent=2), encoding="utf-8")
                relative_original = paths.original.relative_to(self.artifact_store.root).as_posix()
                version.original_path = relative_original
                self.session.commit()
                self.session.refresh(version)
            except Exception:
                self.session.rollback()
                file.status = "failed"
                version.status = "failed"
                self.session.commit()
                raise
            return FileSummary(
                id=file.id,
                display_name=file.display_name,
                status=version.status,
                latest_version=FileVersionSummary(
                    id=version.id,
                    original_filename=version.original_filename,
                    original_path=version.original_path,
                    checksum=version.checksum or "",
                ),
                structure=structure,
            )
        finally:
            temporary_path.unlink(missing_ok=True)

    def delete_workbook(self, *, file_id: str) -> bool:
        file = self.session.get(File, file_id)
        if file is None:
            return False

        version_ids = list(
            self.session.scalars(select(FileVersion.id).where(FileVersion.file_id == file_id))
        )
        self._delete_artifact_tree(file_id=file_id)

        if version_ids:
            self.session.execute(delete(DependencyIssue).where(DependencyIssue.file_version_id.in_(version_ids)))
            self.session.execute(
                delete(WorkbookDependency).where(
                    or_(
                        WorkbookDependency.source_file_version_id.in_(version_ids),
                        WorkbookDependency.target_file_version_id.in_(version_ids),
                    )
                )
            )
            self.session.execute(delete(IngestQuestion).where(IngestQuestion.file_version_id.in_(version_ids)))
            self.session.execute(delete(IngestJob).where(IngestJob.file_version_id.in_(version_ids)))
            self.session.execute(delete(Artifact).where(Artifact.file_version_id.in_(version_ids)))
        self.session.execute(delete(FileVersion).where(FileVersion.file_id == file_id))
        self.session.delete(file)
        self.session.commit()
        return True

    def _delete_artifact_tree(self, *, file_id: str) -> None:
        files_root = (self.artifact_store.root / "files").resolve()
        file_root = (files_root / file_id).resolve()
        if file_root.exists() and file_root.is_relative_to(files_root):
            shutil.rmtree(file_root)


def extract_workbook_structure(path: Path) -> dict:
    workbook = load_workbook(path, data_only=False, read_only=False)
    return {
        "sheets": [
            {
                "name": sheet.title,
                "dimensions": sheet.calculate_dimension(),
                "hidden_state": "visible" if sheet.sheet_state == "visible" else sheet.sheet_state,
                "merged_ranges": [str(cell_range) for cell_range in sheet.merged_cells.ranges],
                "formulas": [
                    {"cell": cell.coordinate, "formula": cell.value}
                    for row in sheet.iter_rows()
                    for cell in row
                    if isinstance(cell.value, str) and cell.value.startswith("=")
                ],
            }
            for sheet in workbook.worksheets
        ],
        "defined_names": extract_defined_names(workbook),
    }


def extract_defined_names(workbook) -> list[dict[str, list[str] | str]]:
    names = []
    defined_names = getattr(workbook.defined_names, "values", lambda: [])()
    for defined_name in defined_names:
        destinations = []
        try:
            destinations = [f"{sheet}!{cells}" for sheet, cells in defined_name.destinations]
        except Exception:
            destinations = [str(getattr(defined_name, "attr_text", ""))]
        names.append({"name": defined_name.name, "destinations": destinations})
    return names
