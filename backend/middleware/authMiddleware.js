const jwt = require("jsonwebtoken");
const store = require("../services/storeService");

function getJwtSecret() {
  return process.env.JWT_SECRET || "dev-only-myai-local-secret-change-in-production";
}

function extractToken(req) {
  if (req.cookies && req.cookies.myai_token) {
    return req.cookies.myai_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await store.findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Session is invalid or user no longer exists.",
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid token. Please log in again.",
    });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }
  return next();
}

module.exports = { requireAuth, requireAdmin, getJwtSecret };
