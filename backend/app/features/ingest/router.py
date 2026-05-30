from fastapi import APIRouter, HTTPException, Request

from app.features.ingest.schemas import IngestJobSummary, IngestQuestionSummary
from app.features.ingest.service import IngestService


router = APIRouter(prefix="/api/ingest", tags=["ingest"])


def get_service(request: Request) -> IngestService:
    return IngestService(
        session=request.app.state.db_session,
        artifact_store=request.app.state.artifact_store,
        gateway=request.app.state.gateway_factory(None),
        settings=request.app.state.settings,
        runner=request.app.state.job_runner,
    )


@router.post("/{file_version_id}/start", response_model=IngestJobSummary)
def start_ingest(file_version_id: str, request: Request) -> IngestJobSummary:
    try:
        return get_service(request).start(file_version_id=file_version_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.get("/{file_version_id}/questions", response_model=list[IngestQuestionSummary])
def read_questions(file_version_id: str, request: Request) -> list[IngestQuestionSummary]:
    return get_service(request).questions(file_version_id=file_version_id)
