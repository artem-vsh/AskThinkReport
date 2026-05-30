from pydantic import BaseModel


class IngestJobSummary(BaseModel):
    id: str
    file_version_id: str
    status: str


class IngestQuestionSummary(BaseModel):
    id: str
    file_version_id: str
    question_text: str
    kind: str
    options: list[str] = []
    status: str
    answer_text: str | None = None


class IngestQuestionAnswerRequest(BaseModel):
    answer: str
