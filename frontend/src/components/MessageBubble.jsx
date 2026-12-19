import React, { useState } from "react";
import {
  Sparkles,
  User,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  VolumeX,
  Paperclip,
} from "lucide-react";
import { MarkdownContent } from "../utils/markdown";
import { TypingIndicator } from "./TypingIndicator";

function formatTime(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function MessageBubble({ message, isStreaming, onFeedback }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState(null);
  const [speaking, setSpeaking] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleSpeak = () => {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      String(message.content || "").replace(/[#*`>_]/g, "")
    );
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleFeedback = (value) => {
    setRating(value);
    onFeedback?.(message.id, value);
  };

  return (
    <div className={`message-row ${isUser ? "user" : "assistant"}`}>
      <div className={`avatar ${isUser ? "user" : "assistant"}`}>
        {isUser ? <User size={16} /> : <Sparkles size={16} />}
      </div>

      <div className="message-body">
        <div className="message-bubble">
          {Array.isArray(message.attachments) && message.attachments.length > 0 && (
            <div className="message-attachments">
              {message.attachments.map((att, idx) => (
                <span key={idx} className="attachment-chip">
                  <Paperclip size={12} />
                  {att.name}
                </span>
              ))}
            </div>
          )}

          {isUser ? (
            <div style={{ whiteSpace: "pre-wrap" }}>{message.content}</div>
          ) : !message.content && isStreaming ? (
            <TypingIndicator />
          ) : (
            <MarkdownContent content={message.content} />
          )}
        </div>

        <div className="message-meta">
          <span>{formatTime(message.createdAt)}</span>
          {!isUser && !isStreaming && message.usage?.provider === "mock" && (
            <span>• Mock AI</span>
          )}

          {!isUser && !isStreaming && message.content && (
            <div className="message-actions">
              <button type="button" className="action-btn" onClick={handleCopy} title="Copy message">
                {copied ? <Check size={13} /> : <Copy size={13} />}
              </button>
              {typeof window !== "undefined" && "speechSynthesis" in window && (
                <button
                  type="button"
                  className={`action-btn ${speaking ? "active" : ""}`}
                  onClick={handleSpeak}
                  title={speaking ? "Stop reading" : "Read aloud"}
                >
                  {speaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
              )}
              <button
                type="button"
                className={`action-btn ${rating === "up" ? "active" : ""}`}
                onClick={() => handleFeedback("up")}
                title="Good response"
              >
                <ThumbsUp size={13} />
              </button>
              <button
                type="button"
                className={`action-btn ${rating === "down" ? "active" : ""}`}
                onClick={() => handleFeedback("down")}
                title="Needs improvement"
              >
                <ThumbsDown size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
