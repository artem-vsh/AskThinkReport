import { apiGet, apiPost } from "../../shared/api/client";
import type { IngestJobSummary, IngestQuestion } from "../../shared/api/types";

export function startIngest(fileVersionId: string) {
  return apiPost<IngestJobSummary>(`/api/ingest/${fileVersionId}/start`);
}

export function getIngestQuestions(fileVersionId: string) {
  return apiGet<IngestQuestion[]>(`/api/ingest/${fileVersionId}/questions`);
}

export function answerIngestQuestion(questionId: string, answer: string) {
  return apiPost<IngestQuestion, { answer: string }>(`/api/ingest/questions/${questionId}`, { answer });
}

export function getIngestStatus(fileVersionId: string) {
  return apiGet<IngestJobSummary>(`/api/ingest/${fileVersionId}/status`);
}

export async function pollIngestQuestions(
  fileVersionId: string,
  { intervalMs = 750, timeoutMs = 15_000 }: { intervalMs?: number; timeoutMs?: number } = {}
) {
  const deadline = Date.now() + timeoutMs;
  let lastJob = await getIngestStatus(fileVersionId);

  while (Date.now() <= deadline) {
    const questions = await getIngestQuestions(fileVersionId);
    if (questions.length > 0 || lastJob.status === "completed" || lastJob.status === "failed") {
      return { job: lastJob, questions };
    }
    await delay(intervalMs);
    lastJob = await getIngestStatus(fileVersionId);
  }

  return { job: lastJob, questions: await getIngestQuestions(fileVersionId) };
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
