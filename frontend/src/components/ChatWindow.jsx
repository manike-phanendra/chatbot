import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { MessageBubble } from "./MessageBubble";

export function ChatWindow({
  messages,
  isStreaming,
  error,
  onClearError,
  onFeedback,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
  }, [messages, isStreaming]);

  return (
    <div className="chat-scroll">
      <div className="chat-container">
        {error && (
          <div className="banner error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="icon-btn sm"
              onClick={onClearError}
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {messages.map((msg, idx) => (
          <MessageBubble
            key={msg.id || idx}
            message={msg}
            isStreaming={isStreaming && idx === messages.length - 1 && msg.role === "assistant"}
            onFeedback={onFeedback}
          />
        ))}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
