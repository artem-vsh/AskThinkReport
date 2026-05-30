import { apiGet, apiPost, apiPostForm } from "../../shared/api/client";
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

export function uploadWorkbook(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return apiPostForm<WorkbookFile>("/api/files", formData);
}
