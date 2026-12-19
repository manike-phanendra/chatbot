const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      required: true,
    },
    rating: {
      type: String,
      enum: ["up", "down"],
      required: true,
    },
    comment: {
      type: String,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

feedbackSchema.index({ userId: 1, messageId: 1 }, { unique: true });

module.exports = mongoose.model("Feedback", feedbackSchema);
