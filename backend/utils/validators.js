const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MESSAGE_LENGTH = 16000;
const MAX_TITLE_LENGTH = 120;
const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function validateRegisterInput({ name, email, password }) {
  const errors = [];
  const cleanName = String(name || "").trim();
  const cleanEmail = normalizeEmail(email);
  const rawPassword = String(password || "");

  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.push("Name must be between 2 and 80 characters.");
  }
  if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 160) {
    errors.push("Please provide a valid email address.");
  }
  if (rawPassword.length < 8 || rawPassword.length > 128) {
    errors.push("Password must be between 8 and 128 characters.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { name: cleanName, email: cleanEmail, password: rawPassword },
  };
}

function validateLoginInput({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  const rawPassword = String(password || "");
  if (!EMAIL_REGEX.test(cleanEmail) || !rawPassword) {
    return { valid: false, errors: ["Email and password are required."] };
  }
  return { valid: true, data: { email: cleanEmail, password: rawPassword } };
}

function validateMessageInput({ content, attachments }) {
  const cleanContent = String(content || "").trim();
  if (!cleanContent) {
    return { valid: false, error: "Message content cannot be empty." };
  }
  if (cleanContent.length > MAX_MESSAGE_LENGTH) {
    return {
      valid: false,
      error: `Message exceeds the ${MAX_MESSAGE_LENGTH} character limit.`,
    };
  }

  const safeAttachments = [];
  if (Array.isArray(attachments)) {
    if (attachments.length > MAX_ATTACHMENTS) {
      return {
        valid: false,
        error: `A maximum of ${MAX_ATTACHMENTS} attachments is allowed per message.`,
      };
    }
    for (const att of attachments) {
      const size = Number(att?.size || 0);
      if (size > MAX_ATTACHMENT_SIZE) {
        return {
          valid: false,
          error: "Each attachment must be 5 MB or smaller.",
        };
      }
      safeAttachments.push({
        name: String(att?.name || "file").slice(0, 140),
        type: String(att?.type || "application/octet-stream").slice(0, 100),
        size,
      });
    }
  }

  return {
    valid: true,
    data: { content: cleanContent, attachments: safeAttachments },
  };
}

function validateTitle(title) {
  const clean = String(title || "").trim();
  if (!clean) return { valid: false, error: "Title cannot be empty." };
  return { valid: true, value: clean.slice(0, MAX_TITLE_LENGTH) };
}

function generateTitleFromMessage(content) {
  const cleaned = String(content || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "New chat";
  return cleaned.length > 44 ? `${cleaned.slice(0, 44).trim()}…` : cleaned;
}

module.exports = {
  normalizeEmail,
  validateRegisterInput,
  validateLoginInput,
  validateMessageInput,
  validateTitle,
  generateTitleFromMessage,
};
