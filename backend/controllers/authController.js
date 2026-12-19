const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const store = require("../services/storeService");
const { getJwtSecret } = require("../middleware/authMiddleware");
const { validateRegisterInput, validateLoginInput } = require("../utils/validators");

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, getJwtSecret(), {
    expiresIn: "7d",
  });
  res.cookie("myai_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: COOKIE_MAX_AGE,
  });
  return token;
}

async function register(req, res, next) {
  try {
    const check = validateRegisterInput(req.body || {});
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
        errors: check.errors,
      });
    }

    const existing = await store.findUserByEmail(check.data.email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(check.data.password, 10);
    const user = await store.createUser({
      name: check.data.name,
      email: check.data.email,
      passwordHash,
      role: "user",
    });

    const token = issueSession(res, user);
    return res.status(201).json({
      success: true,
      user,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const check = validateLoginInput(req.body || {});
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
      });
    }

    const userWithHash = await store.findUserByEmail(check.data.email, true);
    if (!userWithHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const match = await bcrypt.compare(check.data.password, userWithHash.passwordHash);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = {
      id: userWithHash.id,
      name: userWithHash.name,
      email: userWithHash.email,
      role: userWithHash.role,
      createdAt: userWithHash.createdAt,
    };

    const token = issueSession(res, user);
    return res.status(200).json({
      success: true,
      user,
      token,
    });
  } catch (err) {
    return next(err);
  }
}

function logout(req, res) {
  res.clearCookie("myai_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

function me(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

module.exports = { register, login, logout, me };
