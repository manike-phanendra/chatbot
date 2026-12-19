import React, { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Paperclip, Mic, MicOff, Send, Square, X, Sparkles } from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".txt", ".md", ".csv", ".json", ".js", ".py", ".png", ".jpg", ".jpeg", ".webp"];
const TEXT_EXTENSIONS = [".txt", ".md", ".csv", ".json", ".js", ".py"];

export function MessageInput({
  onSend,
  isStreaming,
  onStop,
  onError,
  providerLabel = "Jury Mock AI",
  isLiveProvider = false,
  docked = true,
}) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [recording, setRecording] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const next = [...attachments];
    for (const file of files) {
      if (next.length >= 5) {
        onError?.("Maximum 5 attachments allowed per message.");
        break;
      }
      const lower = file.name.toLowerCase();
      const allowed = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!allowed) {
        onError?.(`Unsupported file type: ${file.name}`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        onError?.(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }

      let extractedText = "";
      if (TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
        try {
          extractedText = (await file.text()).slice(0, 4000);
        } catch {
          extractedText = "";
        }
      }

      next.push({
        name: file.name,
        type: file.type || "application/octet-stream",
        size: file.size,
        extractedText,
      });
    }
    setAttachments(next);
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onError?.("Voice input is not supported in this browser.");
      return;
    }

    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);

    recognitionRef.current = recognition;
    setRecording(true);
    recognition.start();
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || isStreaming) return;

    let finalContent = trimmed;
    const textFiles = attachments.filter((a) => a.extractedText);
    if (textFiles.length > 0) {
      const fileContext = textFiles
        .map((a) => `[Attached file: ${a.name}]\n${a.extractedText}`)
        .join("\n\n");
      finalContent = trimmed ? `${trimmed}\n\n${fileContext}` : fileContext;
    }

    onSend(
      finalContent,
      attachments.map((a) => ({ name: a.name, type: a.type, size: a.size }))
    );
    setText("");
    setAttachments([]);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = (text.trim().length > 0 || attachments.length > 0) && !isStreaming;

  return (
    <div className={`composer-wrap ${docked ? "docked" : ""}`}>
      <div className="composer-box">
        {attachments.length > 0 && (
          <div className="composer-attachments">
            {attachments.map((att, idx) => (
              <span key={idx} className="attachment-chip">
                <Paperclip size={12} />
                {att.name}
                <button
                  type="button"
                  className="icon-btn sm"
                  onClick={() => removeAttachment(idx)}
                  aria-label={`Remove ${att.name}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          className="composer-textarea"
          rows={1}
          placeholder="Tell Jury what you'd like to build or ask…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={12000}
        />

        <div className="composer-footer">
          <div className="composer-tools">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept={ALLOWED_EXTENSIONS.join(",")}
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="composer-circle-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach document or image (.txt, .md, .csv, .json, .png, .jpg)"
              aria-label="Attach file"
            >
              <Paperclip size={16} />
            </button>
            <button
              type="button"
              className={`composer-circle-btn ${recording ? "recording" : ""}`}
              onClick={toggleVoice}
              title={recording ? "Stop recording" : "Voice input"}
              aria-label={recording ? "Stop recording" : "Voice input"}
            >
              {recording ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <Link to="/settings" className="provider-pill" title="Configure AI provider">
              <span className={`provider-pill-icon ${isLiveProvider ? "live" : ""}`}>
                <Sparkles size={13} />
              </span>
              {providerLabel}
            </Link>
          </div>

          <div style={{ display: "flex", alignItems: "center" }}>
            {text.length > 0 && (
              <span className="char-count">{text.length.toLocaleString()}</span>
            )}
            {isStreaming ? (
              <button
                type="button"
                className="send-btn stop"
                onClick={onStop}
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                className="send-btn"
                onClick={handleSubmit}
                disabled={!canSend}
                title="Send message"
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {docked && (
        <div className="composer-hint">
          Jury can make mistakes. Never share sensitive passwords or secret API keys in chat.
        </div>
      )}
    </div>
  );
}
