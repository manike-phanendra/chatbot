import type { Config } from "@netlify/functions";

const MAX_MESSAGES = 20;
const MAX_CONTENT_LENGTH = 16000;
const GEMINI_OPENAI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

export default async (req: Request) => {
  const apiKey = (Netlify.env.get("GEMINI_API_KEY") || "").trim();
  if (!apiKey) {
    return Response.json(
      {
        success: false,
        message: "GEMINI_API_KEY is not configured in Netlify environment variables.",
      },
      { status: 503 }
    );
  }

  let body: { messages?: Array<{ role?: string; content?: string }> };
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  const messages = rawMessages
    .filter(
      (m) =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m?.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-MAX_MESSAGES)
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: String(m.content).slice(0, MAX_CONTENT_LENGTH),
    }));

  if (messages.length === 0) {
    return Response.json(
      { success: false, message: "At least one message is required." },
      { status: 400 }
    );
  }

  const model = (Netlify.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite").trim();

  const upstream = await fetch(GEMINI_OPENAI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [
        {
          role: "system",
          content:
            "You are Jury, a helpful, concise, and accurate AI assistant. Format responses clearly using Markdown.",
        },
        ...messages,
      ],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => "");
    return Response.json(
      {
        success: false,
        message: `Gemini API error (${upstream.status}): ${errText.slice(0, 200)}`,
      },
      { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 }
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
    },
  });
};

export const config: Config = {
  path: "/api/jury-chat",
  method: "POST",
};
