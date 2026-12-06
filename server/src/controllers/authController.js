const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ProviderProfile = require("../models/ProviderProfile");
const AppError = require("../utils/AppError");
const createToken = require("../utils/createToken");
const { config } = require("../config/env");
const { ROLES } = require("../utils/roles");

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    walletBalance: user.walletBalance,
    createdAt: user.createdAt
  };
}

async function register(req, res) {
  const { name, email, phone, password, role, inviteCode } = req.body;

  if (role === ROLES.ADMIN
    && (!config.ADMIN_INVITE_CODE || inviteCode !== config.ADMIN_INVITE_CODE)) {
    throw new AppError(403, "Invalid admin invite code.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await User.create({ name, email, phone, passwordHash, role });
  } catch (error) {
    if (error.code === 11000 && (error.keyPattern?.email || error.keyValue?.email)) {
      throw new AppError(409, "An account with this email already exists.");
    }
    throw error;
  }

  if (role === ROLES.PROVIDER) {
    try {
      await ProviderProfile.create({
        user: user._id,
        category: "",
        area: "",
        verificationStatus: "pending"
      });
    } catch (error) {
      const rollback = await User.deleteOne({ _id: user._id });
      if (rollback.deletedCount !== 1) {
        throw new AppError(500, "Provider profile creation failed and the new account could not be rolled back.");
      }
      throw error;
    }
  }

  const token = createToken(user._id);

  return res.status(201).json({
    success: true,
    token,
    user: toPublicUser(user)
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  if (
    !user
    || typeof password !== "string"
    || typeof user.passwordHash !== "string"
    || user.passwordHash.length === 0
    || !(await bcrypt.compare(password, user.passwordHash))
  ) {
    throw new AppError(401, "Invalid email or password.");
  }

  return res.status(200).json({
    success: true,
    token: createToken(user._id),
    user: toPublicUser(user)
  });
}

function me(req, res) {
  return res.status(200).json({ success: true, user: toPublicUser(req.user) });
}

function adminCheck(req, res) {
  return res.status(200).json({ success: true, message: "Admin access granted." });
}

module.exports = { register, login, me, adminCheck };
