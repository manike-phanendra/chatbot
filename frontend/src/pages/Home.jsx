import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  PanelLeftOpen,
  Sparkles,
  Code2,
  FileText,
  Layers,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { createApiClient, streamFromBackend, streamFromNetlifyFunction } from "../services/api";
import { mockChatService } from "../services/mockChatService";
import { Sidebar } from "../components/Sidebar";
import { ChatWindow } from "../components/ChatWindow";
import { MessageInput } from "../components/MessageInput";
import { UserMenu } from "../components/UserMenu";

const CAPABILITY_CARDS = [
  {
    icon: Code2,
    lead: "Write",
    rest: " & debug code",
    desc: "Generate clean React, JS, or Python snippets with one-click copy.",
    prompt: "Write a reusable React counter component",
  },
  {
    icon: FileText,
    lead: "Analyze",
    rest: " documents",
    desc: "Attach text, Markdown, CSV, or JSON files and ask questions.",
    prompt: "Explain the Jury architecture and tech stack",
  },
  {
    icon: Layers,
    lead: "Build",
    rest: " a roadmap",
    desc: "Break ideas into clear milestones, APIs, and launch checklists.",
    prompt: "Give me a 4-step roadmap to build and deploy a chatbot",
  },
];

export function Home() {
  const { user, isBackendAuth, backendStatus } = useAuth();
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
      } else if (backendStatus.mode === "netlify" && backendStatus.configured) {
        const turn = mockChatService.prepareLiveTurn({
          conversationId: activeId,
          content,
          attachments,
        });
        setActiveId(turn.conversation.id);
        setConversations(mockChatService.listConversations());
        setMessages((prev) =>
          prev.map((m) => (m.id === tempUserId ? turn.userMessage : m))
        );

        const fullText = await streamFromNetlifyFunction({
          messages: turn.contextMessages,
          signal: controller.signal,
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempBotId ? { ...m, content: `${m.content}${chunk}` } : m
              )
            );
          },
        });

        const assistantMessage = mockChatService.finalizeLiveAssistant({
          conversationId: turn.conversation.id,
          content: fullText,
          provider: backendStatus.provider,
          model: backendStatus.model,
        });
        setMessages((prev) =>
          prev.map((m) => (m.id === tempBotId ? assistantMessage : m))
        );
        setConversations(mockChatService.listConversations());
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
  const isNetlifyLive =
    backendStatus.mode === "netlify" && backendStatus.provider !== "mock" && backendStatus.configured;
  const hasLiveBackend =
    backendStatus.available && backendStatus.provider !== "mock" && backendStatus.configured;
  const isLiveProvider = isNetlifyLive || (isBackendAuth && hasLiveBackend);
  const providerDisplayName =
    backendStatus.provider === "gemini"
      ? "Gemini"
      : backendStatus.provider === "groq"
        ? "Groq"
        : backendStatus.provider === "openrouter"
          ? "OpenRouter"
          : backendStatus.provider === "openai"
            ? "OpenAI"
            : "Jury";
  const providerLabel = isLiveProvider
    ? `${providerDisplayName}${backendStatus.model ? ` · ${backendStatus.model}` : ""}`
    : hasLiveBackend
      ? `Sign in for ${providerDisplayName}`
      : backendStatus.available && backendStatus.provider !== "mock" && !backendStatus.configured
        ? `Add ${providerDisplayName} key`
        : isBackendAuth
          ? "Jury Backend (Mock)"
          : "Jury AI";

  const firstName =
    user?.name && user.name !== "Demo User"
      ? ` ${user.name.split(" ")[0]}`
      : "";

  const isEmpty = messages.length === 0;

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
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCollapsed(false)}
                title="Open sidebar"
                aria-label="Open sidebar"
              >
                <PanelLeftOpen size={19} />
              </button>
            )}
            <div className="brand">
              <span className="brand-icon">
                <Sparkles size={16} />
              </span>
              <span>Jury</span>
            </div>
            {!isEmpty && activeConv?.title && (
              <span className="topbar-title-chip">{activeConv.title}</span>
            )}
          </div>

          <div className="topbar-right">
            <UserMenu />
          </div>
        </header>

        {isEmpty ? (
          <section className="hero-stage">
            <div className="hero-inner">
              {error && (
                <div className="banner error" role="alert">
                  <span>{error}</span>
                  <button
                    type="button"
                    className="icon-btn sm"
                    onClick={() => setError("")}
                    aria-label="Dismiss error"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              <div className="jury-orb-wrap" aria-hidden="true">
                <div className="jury-orb" />
                <div className="jury-orb-ring" />
              </div>

              <h1 className="hero-title">Welcome back{firstName}!</h1>
              <p className="hero-subtitle">
                What would you like Jury to help you with today?
              </p>

              <MessageInput
                onSend={handleSend}
                isStreaming={isStreaming}
                onStop={handleStop}
                onError={(msg) => setError(msg)}
                providerLabel={providerLabel}
                isLiveProvider={isLiveProvider}
                docked={false}
              />

              <div className="starter-grid">
                {CAPABILITY_CARDS.map((card, idx) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="starter-card"
                      onClick={() => handleSend(card.prompt, [])}
                    >
                      <span className="starter-icon-badge">
                        <Icon size={20} />
                      </span>
                      <div className="starter-text">
                        <strong>
                          <em>{card.lead}</em>
                          {card.rest}
                        </strong>
                        <span>{card.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : (
          <>
            <ChatWindow
              messages={messages}
              isStreaming={isStreaming}
              error={error}
              onClearError={() => setError("")}
              onFeedback={handleFeedback}
            />

            <MessageInput
              onSend={handleSend}
              isStreaming={isStreaming}
              onStop={handleStop}
              onError={(msg) => setError(msg)}
              providerLabel={providerLabel}
              isLiveProvider={isLiveProvider}
              docked
            />
          </>
        )}
      </main>
    </div>
  );
}
