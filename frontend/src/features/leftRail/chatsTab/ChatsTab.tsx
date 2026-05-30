import { MessageSquarePlus } from "lucide-react";
import { createChat, listChats } from "../api";
import { StatusBadge } from "../../../shared/ui/StatusBadge";

const chats = [
  { id: "triage", title: "Workbook triage", status: "Ready for follow-up", updatedAt: "Today" },
  { id: "margin", title: "Margin bridge report", status: "Running analysis", updatedAt: "Yesterday" }
];

export function ChatsTab() {
  void listChats;
  void createChat;

  return (
    <div>
      <div className="rail-section-heading">
        <h2>Chats</h2>
        <button aria-label="Create chat" className="icon-button" type="button">
          <MessageSquarePlus size={17} />
        </button>
      </div>
      <div className="rail-list">
        {chats.map((chat) => (
          <article className="rail-row" key={chat.id}>
            <div>
              <div className="rail-row__title">{chat.title}</div>
              <div className="rail-row__meta">{chat.updatedAt}</div>
              <StatusBadge tone={chat.status.includes("Ready") ? "success" : "working"}>
                {chat.status}
              </StatusBadge>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
