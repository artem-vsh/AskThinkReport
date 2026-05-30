from pydantic import BaseModel


class ReportRunCreate(BaseModel):
    chat_id: str
    question: str


class ReportRunSummary(BaseModel):
    id: str
    workspace_id: str
    chat_id: str | None
    status: str


class ReportVersionSummary(BaseModel):
    id: str
    run_id: str
    version: int
    status: str


class MarkdownResponse(BaseModel):
    markdown: str
