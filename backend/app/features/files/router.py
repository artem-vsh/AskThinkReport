from fastapi import APIRouter, Request, UploadFile

from app.features.files.schemas import FileSummary
from app.features.files.service import FilesService


router = APIRouter(prefix="/api/files", tags=["files"])


@router.post("", response_model=FileSummary)
def upload_file(file: UploadFile, request: Request) -> FileSummary:
    service = FilesService(session=request.app.state.db_session, artifact_store=request.app.state.artifact_store)
    return service.upload_workbook(filename=file.filename or "workbook.xlsx", stream=file.file)
