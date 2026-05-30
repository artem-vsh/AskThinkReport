import { apiGet, apiPost } from "../../shared/api/client";
import type { ReportRun } from "../../shared/api/types";

export type ChatMessage = {
  id: string;
  author: "user" | "assistant";
  body: string;
};

export type RunStatus = {
  step: string;
  status: "queued" | "running" | "complete";
};

export function getChatMessages(chatId: string) {
  return apiGet<ChatMessage[]>(`/api/chats/${chatId}/messages`);
}

export function sendChatMessage(chatId: string, body: string) {
  return apiPost<ChatMessage, { body: string }>(`/api/chats/${chatId}/messages`, { body });
}

export function getRunStatus(chatId: string) {
  return apiGet<RunStatus[]>(`/api/chats/${chatId}/run-status`);
}

export function listReportRuns(chatId: string) {
  return apiGet<ReportRun[]>(`/api/reports/runs?chat_id=${encodeURIComponent(chatId)}`);
}

export function startReportRun({ chatId, question }: { chatId: string; question: string }) {
  return apiPost<ReportRun, { chat_id: string; question: string }>("/api/reports/runs", {
    chat_id: chatId,
    question
  });
}
