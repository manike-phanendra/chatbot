const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const { connectDatabase, isUsingMongo } = require("./config/database");
const { getProviderConfig } = require("./services/aiService");
const authRoutes = require("./routes/authRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const chatRoutes = require("./routes/chatRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Jury Backend!",
  });
});

app.get("/api/health", (req, res) => {
  const cfg = getProviderConfig();
  res.status(200).json({
    success: true,
    status: "healthy",
    application: "Jury",
    message: "Backend is running successfully",
    provider: cfg.provider,
    model: cfg.model,
    configured: cfg.configured,
    database: isUsingMongo() ? "mongodb" : "in-memory",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/chat", chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDatabase();
  app.listen(PORT, () => {
    const cfg = getProviderConfig();
    console.log(
      `Jury backend running on port ${PORT} (provider: ${cfg.provider}, db: ${
        isUsingMongo() ? "mongodb" : "in-memory"
      })`
    );
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });
}

module.exports = app;
