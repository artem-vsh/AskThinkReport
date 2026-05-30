from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.db.session import get_request_db
from app.features.reporting.schemas import MarkdownResponse, ReportRunCreate, ReportRunSummary, ReportVersionSummary
from app.features.reporting.service import ReportingService


router = APIRouter(prefix="/api/reports", tags=["reports"])


def get_api_key(request: Request) -> str | None:
    try:
        return request.app.state.settings_service.secret_store.get_openai_api_key()
    except Exception:
        return None


def get_service(request: Request, session: Session) -> ReportingService:
    return ReportingService(
        session=session,
        artifact_store=request.app.state.artifact_store,
        gateway=request.app.state.gateway_factory(get_api_key(request)),
        settings=request.app.state.settings,
    )


@router.post("/runs", response_model=ReportRunSummary)
def start_run(
    payload: ReportRunCreate,
    request: Request,
    session: Session = Depends(get_request_db),
) -> ReportRunSummary:
    try:
        return get_service(request, session).start_run(chat_id=payload.chat_id, question=payload.question)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/runs", response_model=list[ReportRunSummary])
def list_runs(
    chat_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> list[ReportRunSummary]:
    try:
        return get_service(request, session).runs(chat_id=chat_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.get("/runs/{run_id}/versions", response_model=list[ReportVersionSummary])
def list_versions(
    run_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> list[ReportVersionSummary]:
    return get_service(request, session).versions(run_id=run_id)


@router.get("/versions/{version_id}/markdown", response_model=MarkdownResponse)
def read_markdown(
    version_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> MarkdownResponse:
    try:
        return MarkdownResponse(markdown=get_service(request, session).markdown(version_id=version_id))
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
