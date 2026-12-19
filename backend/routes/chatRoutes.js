const express = require("express");
const chatController = require("../controllers/chatController");
const { requireAuth } = require("../middleware/authMiddleware");
const { chatLimiter } = require("../middleware/rateLimitMiddleware");

const router = express.Router();

router.use(requireAuth);

router.post("/message", chatLimiter, chatController.sendMessage);
router.post("/stream", chatLimiter, chatController.streamMessage);
router.post("/feedback", chatController.submitFeedback);
router.get("/usage", chatController.getUsage);

module.exports = router;
