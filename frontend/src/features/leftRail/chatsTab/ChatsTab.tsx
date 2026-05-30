import { MessageSquarePlus } from "lucide-react";
import { getChatDisplayTitle, isGenericChatTitle } from "../../chat/displayTitle";
import type { ChatSummary } from "../../../shared/api/types";
import { StatusBadge } from "../../../shared/ui/StatusBadge";

type ChatsTabProps = {
  chats?: ChatSummary[];
  onCreateChat?: () => void;
  onSelectChat?: (chatId: string) => void;
  selectedChatId?: string | null;
};

export function ChatsTab({ chats = [], onCreateChat, onSelectChat, selectedChatId }: ChatsTabProps) {
  return (
    <div>
      <div className="rail-section-heading">
        <h2>Chats</h2>
        <button
          aria-label="Create chat"
          className="icon-button"
          disabled={!onCreateChat}
          onClick={onCreateChat}
          title={onCreateChat ? "Create chat" : "Chat creation is not available here"}
          type="button"
        >
          <MessageSquarePlus size={17} />
        </button>
      </div>
      <div className="rail-list">
        {chats.length === 0 ? (
          <p className="rail-empty-state">No chats yet</p>
        ) : (
          chats.map((chat) => {
            const displayTitle = getChatDisplayTitle(chat);
            const showTimestampMeta = !isGenericChatTitle(chat.title) && chat.updatedAt;

            return (
              <button
                aria-label={`Open chat ${displayTitle}`}
                aria-pressed={selectedChatId === chat.id}
                className="rail-row rail-row--button"
                disabled={!onSelectChat}
                key={chat.id}
                onClick={() => onSelectChat?.(chat.id)}
                type="button"
              >
                <div>
                  <div className="rail-row__title">{displayTitle}</div>
                  {showTimestampMeta ? <div className="rail-row__meta">{chat.updatedAt}</div> : null}
                  <StatusBadge tone={statusTone(chat.status)}>{statusLabel(chat.status)}</StatusBadge>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function statusLabel(status: string) {
  if (status === "active") {
    return "Active";
  }
  if (status === "ready") {
    return "Ready for follow-up";
  }
  if (status === "running") {
    return "Running analysis";
  }
  return status;
}

function statusTone(status: string) {
  if (status === "active" || status === "ready") {
    return "success";
  }
  return "working";
}
