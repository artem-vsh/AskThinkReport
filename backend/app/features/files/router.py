from zipfile import BadZipFile

from fastapi import APIRouter, Depends, HTTPException, Request, Response, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_request_db
from app.features.files.schemas import FileSummary
from app.features.files.service import FilesService


router = APIRouter(prefix="/api/files", tags=["files"])


@router.get("", response_model=list[FileSummary])
def list_files(request: Request, session: Session = Depends(get_request_db)) -> list[FileSummary]:
    service = FilesService(session=session, artifact_store=request.app.state.artifact_store)
    return service.list_workbooks()


@router.post("", response_model=FileSummary)
def upload_file(file: UploadFile, request: Request, session: Session = Depends(get_request_db)) -> FileSummary:
    service = FilesService(session=session, artifact_store=request.app.state.artifact_store)
    try:
        return service.upload_workbook(filename=file.filename or "workbook.xlsx", stream=file.file)
    except BadZipFile as error:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid Excel workbook.") from error


@router.delete("/{file_id}", status_code=204)
def delete_file(file_id: str, request: Request, session: Session = Depends(get_request_db)) -> Response:
    service = FilesService(session=session, artifact_store=request.app.state.artifact_store)
    if not service.delete_workbook(file_id=file_id):
        raise HTTPException(status_code=404, detail="File not found.")
    return Response(status_code=204)
