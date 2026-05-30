import { Send } from "lucide-react";
import { useState } from "react";

type ChatComposerProps = {
  disabledReason?: string;
  isSending?: boolean;
  onSend: (message: string) => Promise<void> | void;
};

export function ChatComposer({ disabledReason, isSending = false, onSend }: ChatComposerProps) {
  const [message, setMessage] = useState("");
  const trimmedMessage = message.trim();
  const isDisabled = trimmedMessage.length === 0 || Boolean(disabledReason) || isSending;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDisabled) {
      return;
    }

    await onSend(trimmedMessage);
    setMessage("");
  }

  return (
    <>
      <form className="chat-composer" onSubmit={handleSubmit}>
        <textarea
          disabled={isSending}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask about the selected workbooks"
          value={message}
        />
        <button disabled={isDisabled} type="submit">
          <Send size={16} />
          Send
        </button>
      </form>
      {disabledReason ? (
        <p aria-live="polite" className="composer-disabled-reason">
          {disabledReason}
        </p>
      ) : null}
    </>
  );
}
