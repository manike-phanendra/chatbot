/**
 * Standalone client-side mock chat & storage service.
 * Powers the live GitHub Pages demo and zero-cost UI testing
 * when no Express backend URL is configured.
 */

const STORAGE_KEY_CONVS = "myai_demo_conversations_v1";
const STORAGE_KEY_MSGS = "myai_demo_messages_v1";
const STORAGE_KEY_USAGE = "myai_demo_usage_v1";
const STORAGE_KEY_FEEDBACK = "myai_demo_feedback_v1";

function uid() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function generateTitle(text) {
  const cleaned = String(text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  return cleaned.length > 44 ? `${cleaned.slice(0, 44).trim()}…` : cleaned;
}

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}

function buildSmartMockResponse(prompt, historyCount, attachments = []) {
  const lower = prompt.toLowerCase();

  if (/\b(hi|hello|hey|good morning|good afternoon|good evening|namaste)\b/.test(lower)) {
    return `Hello! 👋 I'm **Jury**, running in **Standalone Demo (Mock AI)** mode — zero API cost and no setup required.\n\nTry asking me to:\n- **Write code** (e.g. *"Show me a React counter component"*)\n- **Explain the architecture** of Jury\n- **Create a study plan** or summarize a concept\n- **Upload a text file** (\`.txt\`, \`.md\`, \`.json\`, \`.csv\`) to ask about it\n\n*Tip:* This is turn **#${historyCount}** in your conversation. Your chat history is saved automatically in your browser.`;
  }

  if (lower.includes("react") || lower.includes("component") || lower.includes("button") || lower.includes("counter")) {
    return `Here's a clean, reusable **React** component example:\n\n\`\`\`jsx\nimport { useState } from "react";\n\nexport function Counter() {\n  const [count, setCount] = useState(0);\n\n  return (\n    <button onClick={() => setCount((c) => c + 1)}>\n      Clicked {count} {count === 1 ? "time" : "times"}\n    </button>\n  );\n}\n\`\`\`\n\n### Why this works well\n- Uses functional state updates (\`c => c + 1\`) to avoid stale state.\n- Accessible native \`<button>\` element.\n\n> *Mock AI demo mode* — connect the Express backend with an \`OPENAI_API_KEY\` for live LLM generation.`;
  }

  if (lower.includes("python") || lower.includes("code") || lower.includes("javascript") || lower.includes("api") || lower.includes("express")) {
    return `Here's a quick **Express.js** health-check endpoint for Jury:\n\n\`\`\`javascript\napp.get("/api/health", (req, res) => {\n  res.status(200).json({\n    success: true,\n    status: "healthy",\n    application: "Jury",\n    message: "Backend is running successfully",\n  });\n});\n\`\`\`\n\n| Layer | Technology |\n| :--- | :--- |\n| Frontend | React + Vite |\n| Backend | Node.js + Express |\n| Database | MongoDB Atlas (with in-memory fallback) |\n| AI Layer | Mock provider or OpenAI-compatible API |\n\nLet me know if you'd like to explore another part of the stack!`;
  }

  if (lower.includes("architecture") || lower.includes("stack") || lower.includes("how does") || lower.includes("jury") || lower.includes("myai") || lower.includes("guide")) {
    return `### Jury Complete Architecture\n\n1. **Frontend (React + Vite)**\n   - Responsive sidebar, mobile drawer, dark/light themes, Markdown & code blocks, voice input/output.\n2. **Backend (Node.js + Express)**\n   - Auth with \`bcrypt\` + HTTP-only JWT cookies, rate limiting, strict ownership checks on every route.\n3. **AI Service Layer (\`aiService.js\`)**\n   - Clean adapter supporting \`mock\` (zero-cost) and any OpenAI-compatible API with SSE streaming.\n4. **Database (MongoDB Atlas)**\n   - Collections: \`users\`, \`conversations\`, \`messages\`, \`usage\`, \`feedback\` — with automatic in-memory fallback when \`MONGODB_URI\` is empty.\n5. **Hosting**\n   - Frontend auto-deploys to **GitHub Pages** via GitHub Actions; backend deploys to Render/Railway/Fly.io.`;
  }

  if (lower.includes("plan") || lower.includes("roadmap") || lower.includes("learn") || lower.includes("study")) {
    return `Here's a concise **4-step action plan**:\n\n1. **Foundation** — Set up React + Vite and Node.js + Express with \`/api/health\`.\n2. **Core Chat UI** — Build Sidebar, ChatWindow, MessageBubble, and MessageInput with Markdown.\n3. **Auth & Memory** — Add JWT authentication, MongoDB schemas, and bounded conversation context.\n4. **Deploy & Iterate** — Host frontend on GitHub Pages, deploy backend, and plug in a real AI API key when ready.\n\nWould you like me to break down any of these steps in more detail?`;
  }

  if (attachments.length > 0) {
    const names = attachments.map((a) => `\`${a.name}\``).join(", ");
    return `I received your attachment(s): ${names} ✅\n\nIn **Standalone Demo Mode**, text files are read locally in your browser and included with your prompt. Here's a quick summary note:\n- **Prompt length:** ${prompt.length} characters\n- **Conversation turn:** #${historyCount}\n\nTo run full RAG embeddings and real AI Q&A over uploaded documents, connect the Jury backend with an AI provider key in \`backend/.env\`.`;
  }

  return `**Jury Demo Response** *(turn #${historyCount} — mock provider)*\n\nYou asked:\n> ${prompt.replace(/\n/g, "\n> ").slice(0, 360)}\n\nHere's what just happened under the hood:\n- Your message was validated and stored in conversation history.\n- Bounded context (**${historyCount}** user turn(s)) was prepared for the AI service layer.\n- The response streamed progressively with Markdown formatting.\n\n### Next step to enable live AI\nRun the included \`backend/\` server locally or deploy it, set \`AI_PROVIDER=openai\` and \`OPENAI_API_KEY\` in \`backend/.env\`, and point \`VITE_API_URL\` to your backend URL.`;
}

export const mockChatService = {
  listConversations() {
    const list = readJson(STORAGE_KEY_CONVS, []);
    return list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  createConversation(title = "New chat") {
    const list = readJson(STORAGE_KEY_CONVS, []);
    const now = new Date().toISOString();
    const conv = { id: uid(), title, createdAt: now, updatedAt: now };
    list.unshift(conv);
    writeJson(STORAGE_KEY_CONVS, list);
    return conv;
  },

  getConversation(id) {
    const list = readJson(STORAGE_KEY_CONVS, []);
    const conv = list.find((c) => c.id === id) || null;
    if (!conv) return null;
    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    return { conversation: conv, messages: allMsgs[id] || [] };
  },

  renameConversation(id, title) {
    const list = readJson(STORAGE_KEY_CONVS, []);
    const conv = list.find((c) => c.id === id);
    if (!conv) return null;
    conv.title = String(title).trim().slice(0, 120) || conv.title;
    conv.updatedAt = new Date().toISOString();
    writeJson(STORAGE_KEY_CONVS, list);
    return conv;
  },

  deleteConversation(id) {
    const list = readJson(STORAGE_KEY_CONVS, []).filter((c) => c.id !== id);
    writeJson(STORAGE_KEY_CONVS, list);
    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    delete allMsgs[id];
    writeJson(STORAGE_KEY_MSGS, allMsgs);
    return true;
  },

  clearAll() {
    writeJson(STORAGE_KEY_CONVS, []);
    writeJson(STORAGE_KEY_MSGS, {});
    writeJson(STORAGE_KEY_FEEDBACK, {});
  },

  saveFeedback(messageId, rating) {
    const fb = readJson(STORAGE_KEY_FEEDBACK, {});
    fb[messageId] = rating;
    writeJson(STORAGE_KEY_FEEDBACK, fb);
    return { messageId, rating };
  },

  getUsage() {
    return readJson(STORAGE_KEY_USAGE, {
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCost: 0,
    });
  },

  saveLiveExchange({ conversationId, content, attachments = [], assistantText, provider = "gemini", model = "gemini-3.5-flash-lite" }) {
    const convs = readJson(STORAGE_KEY_CONVS, []);
    let conv = convs.find((c) => c.id === conversationId);
    const now = new Date().toISOString();

    if (!conv) {
      conv = { id: uid(), title: generateTitle(content), createdAt: now, updatedAt: now };
      convs.unshift(conv);
    } else if (conv.title === "New chat") {
      conv.title = generateTitle(content);
      conv.updatedAt = now;
    } else {
      conv.updatedAt = now;
    }
    writeJson(STORAGE_KEY_CONVS, convs);

    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    const history = allMsgs[conv.id] || [];
    const userMessage = {
      id: uid(),
      conversationId: conv.id,
      role: "user",
      content,
      attachments: attachments.map((a) => ({ name: a.name, type: a.type, size: a.size })),
      createdAt: now,
    };
    const inputTokens = estimateTokens([...history.map((m) => m.content), content].join(" "));
    const outputTokens = estimateTokens(assistantText);
    const assistantMessage = {
      id: uid(),
      conversationId: conv.id,
      role: "assistant",
      content: assistantText,
      usage: { provider, model, inputTokens, outputTokens, estimatedCost: 0 },
      createdAt: new Date().toISOString(),
    };
    allMsgs[conv.id] = [...history, userMessage, assistantMessage];
    writeJson(STORAGE_KEY_MSGS, allMsgs);

    const usage = this.getUsage();
    usage.requests += 1;
    usage.inputTokens += inputTokens;
    usage.outputTokens += outputTokens;
    writeJson(STORAGE_KEY_USAGE, usage);

    return { conversation: conv, userMessage, assistantMessage };
  },

  prepareLiveTurn({ conversationId, content, attachments = [] }) {
    const convs = readJson(STORAGE_KEY_CONVS, []);
    let conv = convs.find((c) => c.id === conversationId);
    const now = new Date().toISOString();
    if (!conv) {
      conv = { id: uid(), title: generateTitle(content), createdAt: now, updatedAt: now };
      convs.unshift(conv);
    } else if (conv.title === "New chat") {
      conv.title = generateTitle(content);
      conv.updatedAt = now;
    } else {
      conv.updatedAt = now;
    }
    writeJson(STORAGE_KEY_CONVS, convs);

    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    const history = allMsgs[conv.id] || [];
    const userMessage = {
      id: uid(),
      conversationId: conv.id,
      role: "user",
      content,
      attachments: attachments.map((a) => ({ name: a.name, type: a.type, size: a.size })),
      createdAt: now,
    };
    allMsgs[conv.id] = [...history, userMessage];
    writeJson(STORAGE_KEY_MSGS, allMsgs);

    return {
      conversation: conv,
      userMessage,
      contextMessages: [...history, userMessage].slice(-20).map((m) => ({
        role: m.role,
        content: m.content,
      })),
    };
  },

  finalizeLiveAssistant({ conversationId, content, provider = "gemini", model = "gemini-3.5-flash-lite" }) {
    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    const history = allMsgs[conversationId] || [];
    const inputTokens = estimateTokens(history.map((m) => m.content).join(" "));
    const outputTokens = estimateTokens(content);
    const assistantMessage = {
      id: uid(),
      conversationId,
      role: "assistant",
      content,
      usage: { provider, model, inputTokens, outputTokens, estimatedCost: 0 },
      createdAt: new Date().toISOString(),
    };
    allMsgs[conversationId] = [...history, assistantMessage];
    writeJson(STORAGE_KEY_MSGS, allMsgs);

    const usage = this.getUsage();
    usage.requests += 1;
    usage.inputTokens += inputTokens;
    usage.outputTokens += outputTokens;
    writeJson(STORAGE_KEY_USAGE, usage);

    return assistantMessage;
  },

  async streamMessage({ conversationId, content, attachments = [], onMeta, onDelta, signal }) {
    let convs = readJson(STORAGE_KEY_CONVS, []);
    let conv = convs.find((c) => c.id === conversationId);
    const now = new Date().toISOString();

    if (!conv) {
      conv = { id: uid(), title: generateTitle(content), createdAt: now, updatedAt: now };
      convs.unshift(conv);
    } else if (conv.title === "New chat") {
      conv.title = generateTitle(content);
      conv.updatedAt = now;
    } else {
      conv.updatedAt = now;
    }
    writeJson(STORAGE_KEY_CONVS, convs);

    const allMsgs = readJson(STORAGE_KEY_MSGS, {});
    const history = allMsgs[conv.id] || [];
    const userMessage = {
      id: uid(),
      conversationId: conv.id,
      role: "user",
      content,
      attachments: attachments.map((a) => ({ name: a.name, type: a.type, size: a.size })),
      createdAt: now,
    };
    history.push(userMessage);
    allMsgs[conv.id] = history;
    writeJson(STORAGE_KEY_MSGS, allMsgs);

    onMeta?.({ conversation: conv, userMessage });

    const userTurnCount = history.filter((m) => m.role === "user").length;
    const fullText = buildSmartMockResponse(content, userTurnCount, attachments);
    const chunks = fullText.match(/\S+\s*|\n+/g) || [fullText];
    let streamed = "";

    for (const chunk of chunks) {
      if (signal?.aborted) break;
      streamed += chunk;
      onDelta?.(chunk);
      await new Promise((r) => setTimeout(r, 16));
    }

    const inputTokens = estimateTokens(history.map((m) => m.content).join(" "));
    const outputTokens = estimateTokens(streamed);
    const assistantMessage = {
      id: uid(),
      conversationId: conv.id,
      role: "assistant",
      content: streamed || fullText,
      usage: {
        provider: "mock",
        model: "jury-demo-v1",
        inputTokens,
        outputTokens,
        estimatedCost: 0,
      },
      createdAt: new Date().toISOString(),
    };

    allMsgs[conv.id] = [...history, assistantMessage];
    writeJson(STORAGE_KEY_MSGS, allMsgs);

    const usage = this.getUsage();
    usage.requests += 1;
    usage.inputTokens += inputTokens;
    usage.outputTokens += outputTokens;
    writeJson(STORAGE_KEY_USAGE, usage);

    return { conversation: conv, userMessage, assistantMessage };
  },
};
