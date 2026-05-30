import { apiDelete, apiGet, apiPost, apiPostForm } from "../../shared/api/client";
import type { ChatSummary, WorkbookFile } from "../../shared/api/types";

type BackendChatSummary = {
  id: string;
  workspace_id: string;
  title: string;
  status: string;
  updated_at?: string;
  updatedAt?: string;
};

export async function listChats() {
  const chats = await apiGet<BackendChatSummary[]>("/api/chats");
  return chats.map(mapChatSummary);
}

export function createChat(title: string) {
  return apiPost<BackendChatSummary, { title: string }>("/api/chats", { title }).then(mapChatSummary);
}

export function listWorkbookFiles() {
  return apiGet<WorkbookFile[]>("/api/files");
}

export function uploadWorkbook(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return apiPostForm<WorkbookFile>("/api/files", formData);
}

export function deleteWorkbook(fileId: string) {
  return apiDelete<void>(`/api/files/${fileId}`);
}

export function mapChatSummary(chat: BackendChatSummary): ChatSummary {
  const updatedAt = chat.updatedAt ?? chat.updated_at ?? "";
  return {
    id: chat.id,
    workspaceId: chat.workspace_id,
    title: chat.title,
    status: chat.status,
    updatedAt: formatChatTimestamp(updatedAt)
  };
}

export function formatChatTimestamp(value: string): string {
  if (!value) {
    return "";
  }

  const normalized = value.trim().replace(" ", "T");
  const isoMatch = normalized.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]} ${isoMatch[2]}`;
  }

  return value;
}
