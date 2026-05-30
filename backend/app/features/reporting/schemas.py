from pydantic import BaseModel


class ReportRunCreate(BaseModel):
    chat_id: str
    question: str


class ReportRunSummary(BaseModel):
    id: str
    workspace_id: str
    chat_id: str | None
    question: str
    status: str


class ReportVersionSummary(BaseModel):
    id: str
    run_id: str
    version: int
    kind: str
    path: str
    source_refs_json: str | None = None
    status: str


class MarkdownResponse(BaseModel):
    markdown: str
