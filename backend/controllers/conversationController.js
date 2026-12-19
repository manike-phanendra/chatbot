const store = require("../services/storeService");
const { validateTitle } = require("../utils/validators");

async function list(req, res, next) {
  try {
    const conversations = await store.listConversations(req.user.id);
    return res.status(200).json({ success: true, conversations });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const rawTitle = req.body?.title;
    const title = rawTitle ? String(rawTitle).trim().slice(0, 120) : "New chat";
    const conversation = await store.createConversation(req.user.id, title || "New chat");
    return res.status(201).json({ success: true, conversation });
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const conversation = await store.findOwnedConversation(req.user.id, req.params.id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }
    const messages = await store.listMessages(req.user.id, conversation.id);
    return res.status(200).json({ success: true, conversation, messages });
  } catch (err) {
    return next(err);
  }
}

async function rename(req, res, next) {
  try {
    const check = validateTitle(req.body?.title);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }
    const updated = await store.updateConversation(req.user.id, req.params.id, {
      title: check.value,
    });
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }
    return res.status(200).json({ success: true, conversation: updated });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await store.deleteConversation(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }
    return res.status(200).json({ success: true, message: "Conversation deleted." });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, create, getById, rename, remove };
