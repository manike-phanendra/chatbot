import axios from "axios";

const DEFAULT_API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function getApiBaseUrl() {
  const custom = localStorage.getItem("myai_custom_api_url");
  if (custom !== null && custom.trim()) {
    return custom.trim().replace(/\/+$/, "");
  }
  return DEFAULT_API_URL;
}

export const TOKEN_KEY = "myai_auth_token";

export function createApiClient() {
  const baseURL = getApiBaseUrl();
  const instance = axios.create({
    baseURL: baseURL || undefined,
    withCredentials: true,
    timeout: 20000,
    headers: { "Content-Type": "application/json" },
  });

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return instance;
}

export async function checkBackendHealth() {
  const base = getApiBaseUrl();
  if (!base) {
    return { available: false, mode: "demo" };
  }
  try {
    const res = await fetch(`${base}/api/health`, { method: "GET" });
    if (!res.ok) return { available: false, mode: "demo" };
    const data = await res.json();
    return {
      available: Boolean(data?.success),
      mode: "backend",
      provider: data?.provider || "mock",
      model: data?.model || "",
      configured: Boolean(data?.configured),
      database: data?.database || "unknown",
    };
  } catch {
    return { available: false, mode: "demo" };
  }
}

export async function streamFromBackend({
  conversationId,
  content,
  attachments,
  onMeta,
  onDelta,
  onDone,
  signal,
}) {
  const base = getApiBaseUrl();
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${base}/api/chat/stream`, {
    method: "POST",
    headers,
    credentials: "include",
    body: JSON.stringify({ conversationId, content, attachments }),
    signal,
  });

  if (!response.ok || !response.body) {
    let msg = `Request failed (${response.status})`;
    try {
      const err = await response.json();
      if (err?.message) msg = err.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let currentEvent = "message";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        currentEvent = "message";
        continue;
      }
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
        continue;
      }
      if (line.startsWith("data:")) {
        const jsonStr = line.slice(5).trim();
        try {
          const payload = JSON.parse(jsonStr);
          if (currentEvent === "meta") onMeta?.(payload);
          else if (currentEvent === "delta") onDelta?.(payload.text || "");
          else if (currentEvent === "done") onDone?.(payload);
          else if (currentEvent === "error") throw new Error(payload.message || "Stream error");
        } catch (err) {
          if (currentEvent === "error") throw err;
        }
      }
    }
  }
}
