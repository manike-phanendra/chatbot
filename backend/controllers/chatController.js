const store = require("../services/storeService");
const aiService = require("../services/aiService");
const conversationService = require("../services/conversationService");
const { validateMessageInput } = require("../utils/validators");

async function sendMessage(req, res, next) {
  try {
    const check = validateMessageInput(req.body || {});
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const conversation = await conversationService.ensureConversation(
      req.user.id,
      req.body?.conversationId,
      check.data.content
    );

    const userMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: "user",
      content: check.data.content,
      attachments: check.data.attachments,
    });

    const context = await conversationService.getBoundedContext(req.user.id, conversation.id);
    const aiResult = await aiService.generateReply(context);

    const assistantMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: "assistant",
      content: aiResult.content,
      usage: aiResult.usage,
    });

    await store.recordUsage({
      userId: req.user.id,
      ...aiResult.usage,
    });

    return res.status(200).json({
      success: true,
      conversation,
      userMessage,
      assistantMessage,
    });
  } catch (err) {
    return next(err);
  }
}

async function streamMessage(req, res, next) {
  const check = validateMessageInput(req.body || {});
  if (!check.valid) {
    return res.status(400).json({ success: false, message: check.error });
  }

  let conversation;
  let userMessage;
  try {
    conversation = await conversationService.ensureConversation(
      req.user.id,
      req.body?.conversationId,
      check.data.content
    );
    userMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: "user",
      content: check.data.content,
      attachments: check.data.attachments,
    });
  } catch (err) {
    return next(err);
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    sendEvent("meta", { conversation, userMessage });
    const context = await conversationService.getBoundedContext(req.user.id, conversation.id);
    const aiResult = await aiService.streamReply(context, (chunk) => {
      sendEvent("delta", { text: chunk });
    });

    const assistantMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: "assistant",
      content: aiResult.content,
      usage: aiResult.usage,
    });

    await store.recordUsage({
      userId: req.user.id,
      ...aiResult.usage,
    });

    sendEvent("done", { assistantMessage, conversation });
  } catch (err) {
    console.error("Stream error:", err.message);
    sendEvent("error", { message: "Failed to generate AI response." });
  } finally {
    res.end();
  }
}

async function submitFeedback(req, res, next) {
  try {
    const { conversationId, messageId, rating, comment } = req.body || {};
    if (!conversationId || !messageId || !["up", "down"].includes(rating)) {
      return res.status(400).json({
        success: false,
        message: "conversationId, messageId, and rating ('up' or 'down') are required.",
      });
    }

    const owned = await store.findOwnedConversation(req.user.id, conversationId);
    if (!owned) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const feedback = await store.saveFeedback({
      userId: req.user.id,
      conversationId,
      messageId,
      rating,
      comment: String(comment || "").slice(0, 500),
    });

    return res.status(200).json({ success: true, feedback });
  } catch (err) {
    return next(err);
  }
}

async function getUsage(req, res, next) {
  try {
    const summary = await store.getUsageSummary(req.user.id);
    const cfg = aiService.getProviderConfig();
    return res.status(200).json({
      success: true,
      provider: cfg.provider,
      model: cfg.model,
      summary,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { sendMessage, streamMessage, submitFeedback, getUsage };
