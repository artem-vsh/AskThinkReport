import { FileText, MessageSquarePlus } from "lucide-react";
import { ChatComposer } from "./ChatComposer";
import { RunProgress } from "./RunProgress";

type ChatWorkspaceProps = {
  onOpenReport: () => void;
};

export function ChatWorkspace({ onOpenReport }: ChatWorkspaceProps) {
  return (
    <main className="chat-workspace">
      <header className="workspace-header">
        <div>
          <h1>Ask Think Report</h1>
          <p>Turn selected workbook tabs into a sourced narrative report.</p>
        </div>
        <div className="workspace-actions">
          <button className="secondary-button secondary-button--quiet" type="button">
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
        <article className="message message--assistant">
          I found inconsistent period labels across three sheets. I can normalize them before drafting the margin bridge.
        </article>
        <article className="message message--user">Focus the report on revenue, gross margin, and notable workbook risks.</article>
      </section>
      <ChatComposer />
    </main>
  );
}
