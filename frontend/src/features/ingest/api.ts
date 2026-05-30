import { apiGet, apiPost } from "../../shared/api/client";
import type { IngestQuestion } from "../../shared/api/types";

export function getIngestQuestions(workbookId: string) {
  return apiGet<IngestQuestion[]>(`/api/ingest/${workbookId}/questions`);
}

export function answerIngestQuestion(questionId: string, answer: string) {
  return apiPost<IngestQuestion, { answer: string }>(`/api/ingest/questions/${questionId}`, { answer });
}

export function getIngestStatus(workbookId: string) {
  return apiGet<{ status: string }>(`/api/ingest/${workbookId}/status`);
}
