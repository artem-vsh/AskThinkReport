from fastapi import APIRouter, Request

from app.db.repositories import Repository
from app.features.chats.schemas import ChatCreate, ChatSummary


router = APIRouter(prefix="/api/chats", tags=["chats"])


@router.post("", response_model=ChatSummary)
def create_chat(payload: ChatCreate, request: Request) -> ChatSummary:
    repo = Repository(request.app.state.db_session)
    workspace = repo.ensure_default_workspace()
    chat = repo.create_chat(workspace_id=workspace.id, title=payload.title)
    return ChatSummary.model_validate(chat, from_attributes=True)
