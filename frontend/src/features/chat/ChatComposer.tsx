import { Send } from "lucide-react";
import { useState } from "react";
import { sendChatMessage } from "./api";

type ChatComposerProps = {
  chatId?: string;
  onSend?: (message: string) => Promise<void> | void;
};

export function ChatComposer({ chatId = "active", onSend }: ChatComposerProps) {
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (trimmedMessage.length === 0) {
      return;
    }

    if (onSend) {
      await onSend(trimmedMessage);
    } else {
      await sendChatMessage(chatId, trimmedMessage);
    }
    setMessage("");
  }

  return (
    <form className="chat-composer" onSubmit={handleSubmit}>
      <textarea
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Ask about the selected workbooks"
        value={message}
      />
      <button disabled={message.trim().length === 0} type="submit">
        <Send size={16} />
        Send
      </button>
    </form>
  );
}
