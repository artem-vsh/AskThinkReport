import type { ChatSummary } from "../../shared/api/types";

type ChatTitleFields = Pick<ChatSummary, "title" | "updatedAt">;

export function getChatDisplayTitle(chat: ChatTitleFields) {
  if (isGenericChatTitle(chat.title)) {
    return chat.updatedAt.trim() || "Chat";
  }

  return chat.title;
}

export function isGenericChatTitle(title: string) {
  const normalizedTitle = title.trim().toLowerCase();
  return normalizedTitle === "" || normalizedTitle === "untitled";
}
