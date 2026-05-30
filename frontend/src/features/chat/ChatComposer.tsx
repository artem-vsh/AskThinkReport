import { Send } from "lucide-react";
import { useState } from "react";
import { sendChatMessage } from "./api";

export function ChatComposer() {
  void sendChatMessage;
  const [message, setMessage] = useState("");

  return (
    <form className="chat-composer">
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
