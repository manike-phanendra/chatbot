/**
 * AI Provider Service Layer
 * Keeps all external model/provider calls isolated behind one module.
 * Supports:
 *   - "mock": Zero-cost local development provider (default)
 *   - "openai": Any OpenAI-compatible Chat Completions endpoint
 */

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}

function getProviderConfig() {
  const provider = (process.env.AI_PROVIDER || "mock").toLowerCase();
  return {
    provider,
    apiKey: process.env.OPENAI_API_KEY || "",
    model: process.env.OPENAI_MODEL || (provider === "mock" ? "jury-mock-v1" : "gpt-4o-mini"),
    baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
  };
}

function buildMockReply(messages) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const prompt = (lastUser?.content || "").trim();
  const lower = prompt.toLowerCase();
  const turnCount = messages.filter((m) => m.role === "user").length;

  if (!prompt) {
    return "Hello! I'm **Jury** (Mock Provider). Ask me anything to test your chat interface, history, and streaming pipeline.";
  }

  if (/\b(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(lower)) {
    return `Hey there! 👋 I'm **Jury**, running in **mock mode** (zero API cost).\n\nHere are a few things you can test right now:\n- Ask for a code snippet (e.g. *"Write a React button component"*)\n- Ask about this project's architecture\n- Upload a text document to include its content in your prompt\n- Send follow-up questions to verify conversation context (message #${turnCount} in this chat)`;
  }

  if (lower.includes("code") || lower.includes("react") || lower.includes("javascript") || lower.includes("python") || lower.includes("function")) {
    return `Here's an example snippet related to your request:\n\n\`\`\`javascript\n// Sample Express health endpoint for Jury\napp.get("/api/health", (req, res) => {\n  res.status(200).json({\n    success: true,\n    status: "healthy",\n    application: "Jury",\n    message: "Backend is running successfully",\n  });\n});\n\`\`\`\n\n> **Mock mode note:** Connect \`OPENAI_API_KEY\` and set \`AI_PROVIDER=openai\` in \`backend/.env\` to generate live model answers.`;
  }

  if (lower.includes("architecture") || lower.includes("jury") || lower.includes("myai") || lower.includes("guide") || lower.includes("stack")) {
    return `### Jury Architecture Overview\n\n1. **Frontend**: React + Vite with responsive sidebar, markdown rendering, and theme support.\n2. **Backend**: Node.js + Express API with authentication, rate limiting, and ownership checks.\n3. **AI Service Layer**: \`backend/services/aiService.js\` isolates the \`mock\` and real API adapters.\n4. **Database**: MongoDB Atlas via Mongoose (with an automatic in-memory fallback when \`MONGODB_URI\` is empty).\n5. **Hosting**: Static frontend auto-deployed to GitHub Pages; Express API deployable to any Node host.\n\n*Context check:* This conversation currently has **${turnCount}** user message(s).`;
  }

  if (lower.includes("hello") === false && prompt.includes("[Attached file:")) {
    return `I received your prompt along with attached file context! ✅\n\nIn **mock mode**, I've acknowledged your message (turn #${turnCount}) and preserved the context inside this conversation.\n\nWhen you enable a real AI provider (\`AI_PROVIDER=openai\`), the extracted document content will be sent securely through the backend service layer for real Q&A.`;
  }

  return `**Jury Mock Response** *(turn #${turnCount} — zero API spend)*\n\nYou asked:\n> ${prompt.replace(/\n/g, "\n> ").slice(0, 320)}\n\nEverything in your **Jury** pipeline is working:\n- Request validated and authenticated on the backend\n- Bounded conversation history (${messages.length} message(s)) passed to \`aiService.js\`\n- Response persisted and ready to reopen from the sidebar\n\nTo switch to a real LLM, set \`AI_PROVIDER=openai\`, \`OPENAI_API_KEY\`, and \`OPENAI_MODEL\` in \`backend/.env\`.`;
}

async function generateReply(messages) {
  const cfg = getProviderConfig();

  if (cfg.provider === "mock" || !cfg.apiKey) {
    const content = buildMockReply(messages);
    const inputTokens = estimateTokens(messages.map((m) => m.content).join(" "));
    const outputTokens = estimateTokens(content);
    return {
      content,
      usage: {
        provider: "mock",
        model: "jury-mock-v1",
        inputTokens,
        outputTokens,
        estimatedCost: 0,
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          {
            role: "system",
            content: "You are Jury, a helpful, concise, and accurate AI assistant. Format responses clearly using Markdown.",
          },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`AI provider returned ${response.status}: ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || "No response returned by the model.";
    const inputTokens = data?.usage?.prompt_tokens || estimateTokens(messages.map((m) => m.content).join(" "));
    const outputTokens = data?.usage?.completion_tokens || estimateTokens(content);

    return {
      content,
      usage: {
        provider: cfg.provider,
        model: cfg.model,
        inputTokens,
        outputTokens,
        estimatedCost: 0,
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function streamReply(messages, onChunk) {
  const cfg = getProviderConfig();

  if (cfg.provider === "mock" || !cfg.apiKey) {
    const fullContent = buildMockReply(messages);
    const words = fullContent.match(/\S+\s*|\n+/g) || [fullContent];
    for (const chunk of words) {
      onChunk(chunk);
      await new Promise((resolve) => setTimeout(resolve, 18));
    }
    const inputTokens = estimateTokens(messages.map((m) => m.content).join(" "));
    const outputTokens = estimateTokens(fullContent);
    return {
      content: fullContent,
      usage: {
        provider: "mock",
        model: "jury-mock-v1",
        inputTokens,
        outputTokens,
        estimatedCost: 0,
      },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        stream: true,
        messages: [
          {
            role: "system",
            content: "You are Jury, a helpful, concise, and accurate AI assistant. Format responses clearly using Markdown.",
          },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      const errText = await response.text().catch(() => "");
      throw new Error(`AI provider stream returned ${response.status}: ${errText.slice(0, 200)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullContent = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const json = JSON.parse(payload);
          const delta = json?.choices?.[0]?.delta?.content;
          if (delta) {
            fullContent += delta;
            onChunk(delta);
          }
        } catch {
          // Skip malformed SSE fragment
        }
      }
    }

    const inputTokens = estimateTokens(messages.map((m) => m.content).join(" "));
    const outputTokens = estimateTokens(fullContent);
    return {
      content: fullContent,
      usage: {
        provider: cfg.provider,
        model: cfg.model,
        inputTokens,
        outputTokens,
        estimatedCost: 0,
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { generateReply, streamReply, getProviderConfig };
