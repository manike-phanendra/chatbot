const store = require("./storeService");
const { generateTitleFromMessage } = require("../utils/validators");

async function ensureConversation(userId, conversationId, firstPrompt) {
  if (conversationId) {
    const existing = await store.findOwnedConversation(userId, conversationId);
    if (!existing) {
      const err = new Error("Conversation not found.");
      err.statusCode = 404;
      throw err;
    }
    if (existing.title === "New chat" && firstPrompt) {
      const updated = await store.updateConversation(userId, existing.id, {
        title: generateTitleFromMessage(firstPrompt),
      });
      return updated || existing;
    }
    return existing;
  }

  return store.createConversation(userId, generateTitleFromMessage(firstPrompt));
}

async function getBoundedContext(userId, conversationId) {
  const maxContext = Math.max(2, Math.min(50, Number(process.env.MAX_CONTEXT_MESSAGES || 20)));
  const messages = await store.listMessages(userId, conversationId, 200);
  return messages.slice(-maxContext);
}

module.exports = { ensureConversation, getBoundedContext };
