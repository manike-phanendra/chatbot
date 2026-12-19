import React, { useEffect, useRef } from "react";
import { Sparkles, X } from "lucide-react";
import { MessageBubble } from "./MessageBubble";

const STARTER_PROMPTS = [
  {
    title: "Explain MyAI architecture",
    desc: "How the React frontend, Express API, and MongoDB fit together",
    prompt: "Explain the MyAI architecture and tech stack",
  },
  {
    title: "Write a React component",
    desc: "Generate a clean, reusable counter example with hooks",
    prompt: "Write a reusable React counter component",
  },
  {
    title: "Build a roadmap",
    desc: "4-step plan from empty folder to deployed chatbot",
    prompt: "Give me a 4-step roadmap to build and deploy a chatbot",
  },
  {
    title: "Sample Express API",
    desc: "Show the /api/health endpoint from the implementation guide",
    prompt: "Show me the Express /api/health endpoint code",
  },
];

export function ChatWindow({
  messages,
  isStreaming,
  error,
  onClearError,
  onStarterClick,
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
            <button type="button" className="icon-btn sm" onClick={onClearError} aria-label="Dismiss error">
              <X size={15} />
            </button>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-logo">
              <Sparkles size={28} />
            </div>
            <h1>How can I help you today?</h1>
            <p>
              Ask a question, test code generation, attach a text file, or use voice input.
              Conversations stay saved in your history.
            </p>
            <div className="starter-grid">
              {STARTER_PROMPTS.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="starter-card"
                  onClick={() => onStarterClick(item.prompt)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id || idx}
              message={msg}
              isStreaming={isStreaming && idx === messages.length - 1 && msg.role === "assistant"}
              onFeedback={onFeedback}
            />
          ))
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
