const crypto = require("crypto");
const { isUsingMongo } = require("../config/database");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Usage = require("../models/Usage");
const Feedback = require("../models/Feedback");

// In-memory zero-cost fallback when MONGODB_URI is not configured
const memory = {
  users: [],
  conversations: [],
  messages: [],
  usage: [],
  feedback: [],
};

function genId() {
  return crypto.randomBytes(12).toString("hex");
}

function sanitizeUser(u) {
  if (!u) return null;
  const obj = typeof u.toObject === "function" ? u.toObject() : u;
  return {
    id: String(obj._id || obj.id),
    name: obj.name,
    email: obj.email,
    role: obj.role || "user",
    createdAt: obj.createdAt,
  };
}

function serializeConversation(c) {
  if (!c) return null;
  const obj = typeof c.toObject === "function" ? c.toObject() : c;
  return {
    id: String(obj._id || obj.id),
    userId: String(obj.userId),
    title: obj.title,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

function serializeMessage(m) {
  if (!m) return null;
  const obj = typeof m.toObject === "function" ? m.toObject() : m;
  return {
    id: String(obj._id || obj.id),
    conversationId: String(obj.conversationId),
    role: obj.role,
    content: obj.content,
    attachments: obj.attachments || [],
    usage: obj.usage || null,
    createdAt: obj.createdAt,
  };
}

async function createUser({ name, email, passwordHash, role = "user" }) {
  if (isUsingMongo()) {
    const doc = await User.create({ name, email, passwordHash, role });
    return sanitizeUser(doc);
  }
  const now = new Date().toISOString();
  const user = { id: genId(), name, email, passwordHash, role, createdAt: now };
  memory.users.push(user);
  return sanitizeUser(user);
}

async function findUserByEmail(email, includePassword = false) {
  if (isUsingMongo()) {
    const query = User.findOne({ email });
    if (includePassword) query.select("+passwordHash");
    const doc = await query;
    if (!doc) return null;
    if (includePassword) {
      return { ...sanitizeUser(doc), passwordHash: doc.passwordHash };
    }
    return sanitizeUser(doc);
  }
  const user = memory.users.find((u) => u.email === email);
  if (!user) return null;
  return includePassword ? { ...user } : sanitizeUser(user);
}

async function findUserById(id) {
  if (isUsingMongo()) {
    try {
      const doc = await User.findById(id);
      return sanitizeUser(doc);
    } catch {
      return null;
    }
  }
  const user = memory.users.find((u) => u.id === String(id));
  return sanitizeUser(user);
}

async function listConversations(userId) {
  if (isUsingMongo()) {
    const docs = await Conversation.find({ userId }).sort({ updatedAt: -1 }).limit(200);
    return docs.map(serializeConversation);
  }
  return memory.conversations
    .filter((c) => c.userId === String(userId))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .map(serializeConversation);
}

async function createConversation(userId, title = "New chat") {
  if (isUsingMongo()) {
    const doc = await Conversation.create({ userId, title });
    return serializeConversation(doc);
  }
  const now = new Date().toISOString();
  const conv = {
    id: genId(),
    userId: String(userId),
    title,
    createdAt: now,
    updatedAt: now,
  };
  memory.conversations.push(conv);
  return serializeConversation(conv);
}

async function findOwnedConversation(userId, conversationId) {
  if (isUsingMongo()) {
    try {
      const doc = await Conversation.findOne({ _id: conversationId, userId });
      return serializeConversation(doc);
    } catch {
      return null;
    }
  }
  const conv = memory.conversations.find(
    (c) => c.id === String(conversationId) && c.userId === String(userId)
  );
  return serializeConversation(conv);
}

async function updateConversation(userId, conversationId, updates) {
  if (isUsingMongo()) {
    try {
      const doc = await Conversation.findOneAndUpdate(
        { _id: conversationId, userId },
        { ...updates, updatedAt: new Date() },
        { new: true }
      );
      return serializeConversation(doc);
    } catch {
      return null;
    }
  }
  const conv = memory.conversations.find(
    (c) => c.id === String(conversationId) && c.userId === String(userId)
  );
  if (!conv) return null;
  Object.assign(conv, updates, { updatedAt: new Date().toISOString() });
  return serializeConversation(conv);
}

async function deleteConversation(userId, conversationId) {
  if (isUsingMongo()) {
    try {
      const conv = await Conversation.findOneAndDelete({ _id: conversationId, userId });
      if (!conv) return false;
      await Message.deleteMany({ conversationId, userId });
      await Feedback.deleteMany({ conversationId, userId });
      return true;
    } catch {
      return false;
    }
  }
  const idx = memory.conversations.findIndex(
    (c) => c.id === String(conversationId) && c.userId === String(userId)
  );
  if (idx === -1) return false;
  memory.conversations.splice(idx, 1);
  memory.messages = memory.messages.filter(
    (m) => !(m.conversationId === String(conversationId) && m.userId === String(userId))
  );
  memory.feedback = memory.feedback.filter(
    (f) => !(f.conversationId === String(conversationId) && f.userId === String(userId))
  );
  return true;
}

async function createMessage({ conversationId, userId, role, content, attachments = [], usage = null }) {
  if (isUsingMongo()) {
    const doc = await Message.create({
      conversationId,
      userId,
      role,
      content,
      attachments,
      usage: usage || undefined,
    });
    await Conversation.updateOne({ _id: conversationId, userId }, { updatedAt: new Date() });
    return serializeMessage(doc);
  }
  const now = new Date().toISOString();
  const msg = {
    id: genId(),
    conversationId: String(conversationId),
    userId: String(userId),
    role,
    content,
    attachments,
    usage,
    createdAt: now,
  };
  memory.messages.push(msg);
  const conv = memory.conversations.find(
    (c) => c.id === String(conversationId) && c.userId === String(userId)
  );
  if (conv) conv.updatedAt = now;
  return serializeMessage(msg);
}

async function listMessages(userId, conversationId, limit = 100) {
  if (isUsingMongo()) {
    const docs = await Message.find({ userId, conversationId })
      .sort({ createdAt: 1 })
      .limit(limit);
    return docs.map(serializeMessage);
  }
  return memory.messages
    .filter((m) => m.userId === String(userId) && m.conversationId === String(conversationId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-limit)
    .map(serializeMessage);
}

async function recordUsage({ userId, provider, model, inputTokens, outputTokens, estimatedCost = 0 }) {
  if (isUsingMongo()) {
    await Usage.create({ userId, provider, model, inputTokens, outputTokens, estimatedCost });
    return;
  }
  memory.usage.push({
    id: genId(),
    userId: String(userId),
    provider,
    model,
    inputTokens,
    outputTokens,
    estimatedCost,
    createdAt: new Date().toISOString(),
  });
}

async function getUsageSummary(userId) {
  if (isUsingMongo()) {
    const docs = await Usage.find({ userId }).sort({ createdAt: -1 }).limit(500);
    return docs.reduce(
      (acc, item) => ({
        requests: acc.requests + 1,
        inputTokens: acc.inputTokens + (item.inputTokens || 0),
        outputTokens: acc.outputTokens + (item.outputTokens || 0),
        estimatedCost: Number((acc.estimatedCost + (item.estimatedCost || 0)).toFixed(6)),
      }),
      { requests: 0, inputTokens: 0, outputTokens: 0, estimatedCost: 0 }
    );
  }
  const items = memory.usage.filter((u) => u.userId === String(userId));
  return items.reduce(
    (acc, item) => ({
      requests: acc.requests + 1,
      inputTokens: acc.inputTokens + (item.inputTokens || 0),
      outputTokens: acc.outputTokens + (item.outputTokens || 0),
      estimatedCost: Number((acc.estimatedCost + (item.estimatedCost || 0)).toFixed(6)),
    }),
    { requests: 0, inputTokens: 0, outputTokens: 0, estimatedCost: 0 }
  );
}

async function saveFeedback({ userId, conversationId, messageId, rating, comment = "" }) {
  if (isUsingMongo()) {
    const doc = await Feedback.findOneAndUpdate(
      { userId, messageId },
      { userId, conversationId, messageId, rating, comment },
      { upsert: true, new: true }
    );
    return {
      id: String(doc._id),
      messageId: String(doc.messageId),
      rating: doc.rating,
      comment: doc.comment,
    };
  }
  const existing = memory.feedback.find(
    (f) => f.userId === String(userId) && f.messageId === String(messageId)
  );
  if (existing) {
    existing.rating = rating;
    existing.comment = comment;
    return { ...existing };
  }
  const entry = {
    id: genId(),
    userId: String(userId),
    conversationId: String(conversationId),
    messageId: String(messageId),
    rating,
    comment,
    createdAt: new Date().toISOString(),
  };
  memory.feedback.push(entry);
  return { ...entry };
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  listConversations,
  createConversation,
  findOwnedConversation,
  updateConversation,
  deleteConversation,
  createMessage,
  listMessages,
  recordUsage,
  getUsageSummary,
  saveFeedback,
};
