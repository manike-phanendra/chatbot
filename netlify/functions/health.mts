import type { Config } from "@netlify/functions";

export default async () => {
  const apiKey = (Netlify.env.get("GEMINI_API_KEY") || "").trim();
  const model = (Netlify.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite").trim();
  const provider = apiKey ? "gemini" : "mock";

  return Response.json({
    success: true,
    status: "healthy",
    application: "Jury",
    message: "Jury serverless API is running successfully",
    provider,
    model: apiKey ? model : "jury-demo-v1",
    configured: Boolean(apiKey),
    database: "localStorage",
    runtime: "netlify-functions",
  });
};

export const config: Config = {
  path: "/api/health",
  method: "GET",
};
