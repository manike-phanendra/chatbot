import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Sun, Moon, Trash2, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { createApiClient, getApiBaseUrl } from "../services/api";
import { mockChatService } from "../services/mockChatService";

export function Settings() {
  const { user, isBackendAuth, backendStatus, theme, setTheme, refreshConnection } = useAuth();
  const [usage, setUsage] = useState({ requests: 0, inputTokens: 0, outputTokens: 0, estimatedCost: 0 });
  const [apiUrl, setApiUrl] = useState(() => localStorage.getItem("myai_custom_api_url") || getApiBaseUrl());
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    async function loadUsage() {
      if (isBackendAuth) {
        try {
          const api = createApiClient();
          const res = await api.get("/api/chat/usage");
          if (res.data?.summary) setUsage(res.data.summary);
        } catch {
          // ignore
        }
      } else {
        setUsage(mockChatService.getUsage());
      }
    }
    loadUsage();
  }, [isBackendAuth]);

  const handleSaveApiUrl = async () => {
    const trimmed = apiUrl.trim();
    if (trimmed) {
      localStorage.setItem("myai_custom_api_url", trimmed);
    } else {
      localStorage.removeItem("myai_custom_api_url");
    }
    await refreshConnection();
    setSavedNotice("Connection settings updated.");
    setTimeout(() => setSavedNotice(""), 2500);
  };

  const handleClearLocalHistory = () => {
    mockChatService.clearAll();
    setSavedNotice("Local demo chat history cleared.");
    setTimeout(() => setSavedNotice(""), 2500);
  };

  return (
    <div className="page-shell">
      <div className="page-card wide">
        <Link
          to="/"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 16, fontSize: "0.86rem" }}
        >
          <ArrowLeft size={15} /> Back to chat
        </Link>

        <h1>Settings &amp; Usage</h1>
        <p className="subtitle">Manage appearance, backend connection, usage metrics, and privacy.</p>

        {savedNotice && (
          <div
            className="banner"
            style={{
              background: "var(--success-soft)",
              border: "1px solid rgba(16,185,129,0.35)",
              color: "var(--success)",
            }}
          >
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="settings-section">
          <div className="settings-row">
            <div className="settings-label">
              <strong>Profile</strong>
              <span>
                {user?.name} ({user?.email}) — {isBackendAuth ? "Authenticated session" : "Demo Mode"}
              </span>
            </div>
            {!isBackendAuth && (
              <Link className="btn btn-secondary" to="/login">
                Log in
              </Link>
            )}
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-row">
            <div className="settings-label">
              <strong>Appearance</strong>
              <span>Choose between dark and light interface themes.</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className={`btn ${theme === "dark" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setTheme("dark")}
              >
                <Moon size={15} /> Dark
              </button>
              <button
                type="button"
                className={`btn ${theme === "light" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setTheme("light")}
              >
                <Sun size={15} /> Light
              </button>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-label" style={{ marginBottom: 10 }}>
            <strong>Backend API Connection</strong>
            <span>
              Status:{" "}
              {backendStatus.available
                ? `Connected — ${backendStatus.provider}${backendStatus.model ? ` (${backendStatus.model})` : ""} / ${backendStatus.database}${
                    backendStatus.provider !== "mock" && !backendStatus.configured
                      ? " — waiting for API key in backend/.env"
                      : ""
                  }`
                : "Standalone Demo Mode (no backend connected)"}
            </span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              type="url"
              className="form-input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="http://localhost:5000 (leave empty for Demo Mode)"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
            />
            <button type="button" className="btn btn-primary" onClick={handleSaveApiUrl}>
              <RefreshCw size={15} /> Test &amp; Save
            </button>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-label">
            <strong>Live Google Gemini API Setup</strong>
            <span>
              Keys are kept strictly on the backend (never in browser code). Get a free API key from{" "}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
                Google AI Studio
              </a>
              , paste it into <code>backend/.env</code>, and restart the backend server:
            </span>
          </div>
          <pre
            style={{
              margin: "12px 0 0",
              padding: "12px 14px",
              borderRadius: "10px",
              background: "var(--bg-code)",
              border: "1px solid var(--border-strong)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.82rem",
              color: "#f5e699",
              overflowX: "auto",
            }}
          >{`AI_PROVIDER=gemini\nGEMINI_API_KEY=your_key_here\nGEMINI_MODEL=gemini-3.5-flash-lite`}</pre>
          <p style={{ margin: "10px 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Also supports <code>groq</code>, <code>openrouter</code>, <code>openai</code>, and <code>mock</code>.
          </p>
        </div>

        <div className="settings-section">
          <div className="settings-label">
            <strong>Usage Summary</strong>
            <span>Estimated requests and token count for your current mode.</span>
          </div>
          <div className="stat-grid">
            <div className="stat-box">
              <span>Requests</span>
              <strong>{usage.requests}</strong>
            </div>
            <div className="stat-box">
              <span>Input tokens</span>
              <strong>{usage.inputTokens.toLocaleString()}</strong>
            </div>
            <div className="stat-box">
              <span>Output tokens</span>
              <strong>{usage.outputTokens.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-row">
            <div className="settings-label">
              <strong>Local Demo History</strong>
              <span>Delete all conversations stored in this browser&apos;s localStorage.</span>
            </div>
            <button type="button" className="btn btn-danger" onClick={handleClearLocalHistory}>
              <Trash2 size={15} /> Clear local chats
            </button>
          </div>
        </div>

        <div className="settings-section" style={{ paddingBottom: 0 }}>
          <div className="settings-label">
            <strong>Privacy &amp; Security Notice</strong>
            <span>
              API keys are never stored or exposed in frontend code. In Demo Mode, messages are saved
              only in your browser. When connected to a backend, every request is scoped to your
              authenticated account.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
