const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { config } = require("../config/env");

const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new AppError(401, "Authentication required.");
  }

  let payload;
  try {
    payload = jwt.verify(match[1], config.JWT_SECRET);
  } catch {
    throw new AppError(401, "Invalid or expired token.");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, "The account for this token no longer exists.");
  }

  req.user = user;
  return next();
});

module.exports = protect;
