import React, { useEffect, useState, useRef, useCallback } from "react";
import { PanelLeftOpen, Sun, Moon, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { createApiClient, streamFromBackend } from "../services/api";
import { mockChatService } from "../services/mockChatService";
import { Sidebar } from "../components/Sidebar";
import { ChatWindow } from "../components/ChatWindow";
import { MessageInput } from "../components/MessageInput";

export function Home() {
  const { isBackendAuth, backendStatus, theme, toggleTheme } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(() => window.innerWidth <= 768);
  const abortRef = useRef(null);

  const loadConversations = useCallback(async () => {
    setError("");
    if (isBackendAuth) {
      try {
        const api = createApiClient();
        const res = await api.get("/api/conversations");
        setConversations(res.data?.conversations || []);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load conversations.");
      }
    } else {
      setConversations(mockChatService.listConversations());
    }
  }, [isBackendAuth]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleSelect = async (id) => {
    if (isStreaming) return;
    setError("");
    setActiveId(id);
    if (window.innerWidth <= 768) setCollapsed(true);

    if (isBackendAuth) {
      try {
        const api = createApiClient();
        const res = await api.get(`/api/conversations/${id}`);
        setMessages(res.data?.messages || []);
      } catch (err) {
        setError(err?.response?.data?.message || "Unable to open conversation.");
      }
    } else {
      const data = mockChatService.getConversation(id);
      setMessages(data?.messages || []);
    }
  };

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveId(null);
    setMessages([]);
    setError("");
    if (window.innerWidth <= 768) setCollapsed(true);
  };

  const handleRename = async (id, title) => {
    setError("");
    if (isBackendAuth) {
      try {
        const api = createApiClient();
        const res = await api.patch(`/api/conversations/${id}`, { title });
        const updated = res.data?.conversation;
        if (updated) {
          setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
        }
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to rename conversation.");
      }
    } else {
      const updated = mockChatService.renameConversation(id, title);
      if (updated) {
        setConversations(mockChatService.listConversations());
      }
    }
  };

  const handleDelete = async (id) => {
    setError("");
    if (isBackendAuth) {
      try {
        const api = createApiClient();
        await api.delete(`/api/conversations/${id}`);
        setConversations((prev) => prev.filter((c) => c.id !== id));
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to delete conversation.");
        return;
      }
    } else {
      mockChatService.deleteConversation(id);
      setConversations(mockChatService.listConversations());
    }

    if (activeId === id) {
      setActiveId(null);
      setMessages([]);
    }
  };

  const handleFeedback = async (messageId, rating) => {
    if (isBackendAuth && activeId) {
      try {
        const api = createApiClient();
        await api.post("/api/chat/feedback", {
          conversationId: activeId,
          messageId,
          rating,
        });
      } catch {
        // Silent feedback error
      }
    } else {
      mockChatService.saveFeedback(messageId, rating);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const handleSend = async (content, attachments = []) => {
    if (isStreaming) return;
    setError("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const tempUserId = `temp-user-${Date.now()}`;
    const tempBotId = `temp-bot-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        role: "user",
        content,
        attachments,
        createdAt: new Date().toISOString(),
      },
      {
        id: tempBotId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      if (isBackendAuth) {
        let resolvedConvId = activeId;
        await streamFromBackend({
          conversationId: activeId,
          content,
          attachments,
          signal: controller.signal,
          onMeta: ({ conversation, userMessage }) => {
            if (conversation?.id) {
              resolvedConvId = conversation.id;
              setActiveId(conversation.id);
              setConversations((prev) => {
                const exists = prev.some((c) => c.id === conversation.id);
                if (exists) {
                  return [conversation, ...prev.filter((c) => c.id !== conversation.id)];
                }
                return [conversation, ...prev];
              });
            }
            if (userMessage) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempUserId ? userMessage : m))
              );
            }
          },
          onDelta: (textChunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempBotId ? { ...m, content: `${m.content}${textChunk}` } : m
              )
            );
          },
          onDone: ({ assistantMessage, conversation }) => {
            if (assistantMessage) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempBotId ? assistantMessage : m))
              );
            }
            if (conversation?.id || resolvedConvId) {
              loadConversations();
            }
          },
        });
      } else {
        await mockChatService.streamMessage({
          conversationId: activeId,
          content,
          attachments,
          signal: controller.signal,
          onMeta: ({ conversation, userMessage }) => {
            if (conversation?.id) {
              setActiveId(conversation.id);
              setConversations(mockChatService.listConversations());
            }
            if (userMessage) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempUserId ? userMessage : m))
              );
            }
          },
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempBotId ? { ...m, content: `${m.content}${chunk}` } : m
              )
            );
          },
        });
        setConversations(mockChatService.listConversations());
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Failed to get response.");
        setMessages((prev) => prev.filter((m) => m.id !== tempBotId || m.content));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const activeConv = conversations.find((c) => c.id === activeId);
  const isLiveProvider = isBackendAuth && backendStatus.provider && backendStatus.provider !== "mock";

  return (
    <div className="app-shell">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNewChat={handleNewChat}
        onSelect={handleSelect}
        onRename={handleRename}
        onDelete={handleDelete}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            {collapsed && (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setCollapsed(false)}
                  title="Open sidebar"
                  aria-label="Open sidebar"
                >
                  <PanelLeftOpen size={19} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={handleNewChat}
                  title="New chat"
                  aria-label="New chat"
                >
                  <Plus size={19} />
                </button>
              </>
            )}
            <span className="topbar-title">{activeConv?.title || "Jury"}</span>
          </div>

          <div className="topbar-right">
            <span
              className={`mode-badge ${isLiveProvider ? "live" : ""}`}
              title={
                isBackendAuth
                  ? `Connected to backend (${backendStatus.database})`
                  : "Using browser mock AI (zero cost)"
              }
            >
              <span className="dot" />
              {isLiveProvider
                ? `Live AI (${backendStatus.provider})`
                : isBackendAuth
                  ? "Backend Mock AI"
                  : "Mock AI Demo"}
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <ChatWindow
          messages={messages}
          isStreaming={isStreaming}
          error={error}
          onClearError={() => setError("")}
          onStarterClick={(prompt) => handleSend(prompt, [])}
          onFeedback={handleFeedback}
        />

        <MessageInput
          onSend={handleSend}
          isStreaming={isStreaming}
          onStop={handleStop}
          onError={(msg) => setError(msg)}
        />
      </main>
    </div>
  );
}
