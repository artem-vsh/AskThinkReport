import { FileText, MessageSquarePlus } from "lucide-react";
import type { ChatSummary } from "../../shared/api/types";
import { ChatComposer } from "./ChatComposer";
import { getChatDisplayTitle } from "./displayTitle";
import { RunProgress } from "./RunProgress";

export type ChatReportRun = {
  chatId?: string | null;
  id?: string;
  question: string;
  status: string;
};

type ChatWorkspaceProps = {
  isSending?: boolean;
  latestRun?: ChatReportRun | null;
  onCreateChat?: () => void;
  onOpenReport: () => void;
  onSendMessage?: (message: string) => Promise<void> | void;
  selectedChat?: ChatSummary | null;
};

export function ChatWorkspace({
  isSending = false,
  latestRun,
  onCreateChat,
  onOpenReport,
  onSendMessage,
  selectedChat
}: ChatWorkspaceProps) {
  const sendDisabledReason = onSendMessage ? undefined : "Report sending is not available here.";
  const heading = selectedChat ? getChatDisplayTitle(selectedChat) : "Ask Think Report";

  return (
    <main className="chat-workspace">
      <header className="workspace-header">
        <div>
          <h1>{heading}</h1>
          <p>Turn selected workbook tabs into a sourced narrative report.</p>
        </div>
        <div className="workspace-actions">
          <button
            className="secondary-button secondary-button--quiet"
            disabled={!onCreateChat}
            onClick={onCreateChat}
            title={onCreateChat ? "New chat" : "Chat creation is not available here"}
            type="button"
          >
            <MessageSquarePlus size={16} />
            New chat
          </button>
          <button className="secondary-button" onClick={onOpenReport} type="button">
            <FileText size={16} />
            Open report
          </button>
        </div>
      </header>
      <RunProgress />
      <section className="message-stack" aria-label="Conversation">
        {latestRun ? (
          <>
            <article className="message message--user">{latestRun.question}</article>
            <article className="message message--assistant">
              <strong>{formatRunStatus(latestRun.status)}</strong>
              {latestRun.id ? <span> Run {latestRun.id}</span> : null}
            </article>
          </>
        ) : (
          <article className="message message--assistant">
            {selectedChat ? "No messages yet." : "Select or create a chat to start a report run."}
          </article>
        )}
      </section>
      <ChatComposer
        disabledReason={sendDisabledReason}
        isSending={isSending}
        onSend={onSendMessage ?? (() => undefined)}
      />
    </main>
  );
}

function formatRunStatus(status: string) {
  if (["preview_ready", "ready", "complete", "completed"].includes(status)) {
    return "Report ready";
  }

  if (status === "failed") {
    return "Report failed";
  }

  return "Report running";
}
