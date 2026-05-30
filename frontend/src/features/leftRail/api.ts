import { apiGet, apiPost } from "../../shared/api/client";
import type { ChatSummary, WorkbookFile } from "../../shared/api/types";

export function listChats() {
  return apiGet<ChatSummary[]>("/api/chats");
}

export function createChat(title: string) {
  return apiPost<ChatSummary, { title: string }>("/api/chats", { title });
}

export function listWorkbookFiles() {
  return apiGet<WorkbookFile[]>("/api/files");
}

export function uploadWorkbook(fileName: string) {
  return apiPost<WorkbookFile, { fileName: string }>("/api/files/upload", { fileName });
}
