from typing import Any

from pydantic import BaseModel


class FileVersionSummary(BaseModel):
    id: str
    original_filename: str
    original_path: str
    checksum: str


class FileSummary(BaseModel):
    id: str
    display_name: str
    status: str = "uploaded"
    latest_version: FileVersionSummary
    structure: dict[str, Any]
