from datetime import datetime

from pydantic import BaseModel


class ChatCreate(BaseModel):
    title: str = "Untitled"


class ChatSummary(BaseModel):
    id: str
    workspace_id: str
    title: str
    status: str
    updated_at: datetime
