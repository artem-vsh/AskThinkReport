from fastapi import APIRouter, HTTPException, Request

from app.features.reporting.schemas import MarkdownResponse, ReportRunCreate, ReportRunSummary, ReportVersionSummary
from app.features.reporting.service import ReportingService


router = APIRouter(prefix="/api/reports", tags=["reports"])


def get_service(request: Request) -> ReportingService:
    return ReportingService(
        session=request.app.state.db_session,
        artifact_store=request.app.state.artifact_store,
        gateway=request.app.state.gateway_factory(None),
        settings=request.app.state.settings,
    )


@router.post("/runs", response_model=ReportRunSummary)
def start_run(payload: ReportRunCreate, request: Request) -> ReportRunSummary:
    try:
        return get_service(request).start_run(chat_id=payload.chat_id, question=payload.question)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.get("/runs/{run_id}/versions", response_model=list[ReportVersionSummary])
def list_versions(run_id: str, request: Request) -> list[ReportVersionSummary]:
    return get_service(request).versions(run_id=run_id)


@router.get("/versions/{version_id}/markdown", response_model=MarkdownResponse)
def read_markdown(version_id: str, request: Request) -> MarkdownResponse:
    try:
        return MarkdownResponse(markdown=get_service(request).markdown(version_id=version_id))
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
