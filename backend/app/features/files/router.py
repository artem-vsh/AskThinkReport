from zipfile import BadZipFile

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_request_db
from app.features.files.schemas import FileSummary
from app.features.files.service import FilesService


router = APIRouter(prefix="/api/files", tags=["files"])


@router.post("", response_model=FileSummary)
def upload_file(file: UploadFile, request: Request, session: Session = Depends(get_request_db)) -> FileSummary:
    service = FilesService(session=session, artifact_store=request.app.state.artifact_store)
    try:
        return service.upload_workbook(filename=file.filename or "workbook.xlsx", stream=file.file)
    except BadZipFile as error:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid Excel workbook.") from error
