from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.db.session import get_request_db
from app.db.repositories import Repository
from app.features.chats.schemas import ChatCreate, ChatSummary


router = APIRouter(prefix="/api/chats", tags=["chats"])


@router.post("", response_model=ChatSummary)
def create_chat(payload: ChatCreate, request: Request, session: Session = Depends(get_request_db)) -> ChatSummary:
    repo = Repository(session)
    workspace = repo.ensure_default_workspace()
    chat = repo.create_chat(workspace_id=workspace.id, title=payload.title)
    return ChatSummary.model_validate(chat, from_attributes=True)
