import hashlib
import json
import shutil
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import BinaryIO

from openpyxl import load_workbook
from sqlalchemy.orm import Session

from app.db.repositories import Repository
from app.features.files.schemas import FileSummary, FileVersionSummary
from app.storage.artifacts import ArtifactStore


class FilesService:
    def __init__(self, *, session: Session, artifact_store: ArtifactStore) -> None:
        self.session = session
        self.artifact_store = artifact_store
        self.repo = Repository(session)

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
