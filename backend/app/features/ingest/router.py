from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.db.session import get_request_db
from app.features.ingest.schemas import IngestJobSummary, IngestQuestionAnswerRequest, IngestQuestionSummary
from app.features.ingest.service import IngestService


router = APIRouter(prefix="/api/ingest", tags=["ingest"])


def get_api_key(request: Request) -> str | None:
    try:
        return request.app.state.settings_service.secret_store.get_openai_api_key()
    except Exception:
        return None


def get_service(request: Request, session: Session) -> IngestService:
    return IngestService(
        session=session,
        artifact_store=request.app.state.artifact_store,
        gateway=request.app.state.gateway_factory(get_api_key(request)),
        settings=request.app.state.settings,
        runner=request.app.state.job_runner,
    )


@router.post("/{file_version_id}/start", response_model=IngestJobSummary)
def start_ingest(
    file_version_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> IngestJobSummary:
    try:
        return get_service(request, session).start(file_version_id=file_version_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@router.get("/{file_version_id}/questions", response_model=list[IngestQuestionSummary])
def read_questions(
    file_version_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> list[IngestQuestionSummary]:
    return get_service(request, session).questions(file_version_id=file_version_id)


@router.get("/{file_version_id}/status", response_model=IngestJobSummary)
def read_status(
    file_version_id: str,
    request: Request,
    session: Session = Depends(get_request_db),
) -> IngestJobSummary:
    try:
        return get_service(request, session).status(file_version_id=file_version_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.post("/questions/{question_id}", response_model=IngestQuestionSummary)
def answer_question(
    question_id: str,
    payload: IngestQuestionAnswerRequest,
    request: Request,
    session: Session = Depends(get_request_db),
) -> IngestQuestionSummary:
    try:
        return get_service(request, session).answer_question(question_id=question_id, answer=payload.answer)
    except ValueError as error:
        message = str(error)
        status_code = 400 if "empty" in message.lower() else 404
        raise HTTPException(status_code=status_code, detail=message) from error
