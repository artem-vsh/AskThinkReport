import { FileText } from "lucide-react";
import { getChatMessages } from "./api";
import { ChatComposer } from "./ChatComposer";
import { RunProgress } from "./RunProgress";

export function ChatWorkspace() {
  void getChatMessages;

  return (
    <main className="chat-workspace">
      <header className="workspace-header">
        <div>
          <h1>Ask Think Report</h1>
          <p>Turn selected workbook tabs into a sourced narrative report.</p>
        </div>
        <button className="secondary-button" type="button">
          <FileText size={16} />
          Open report
        </button>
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
