const mongoose = require("mongoose");
const { ALLOWED_ROLES, ROLES } = require("../utils/roles");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: {
    type: String,
    required: true,
    trim: true,
    match: /^03\d{2}-\d{7}$/
  },
  area: { type: String, trim: true, maxlength: 100 },
  passwordHash: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: ALLOWED_ROLES,
    default: ROLES.CUSTOMER,
    required: true
  },
  walletBalance: {
    type: Number,
    default: 0,
    min: 0,
    validate: { validator: Number.isInteger, message: "walletBalance must be an integer." }
  },
  createdAt: { type: Date, default: Date.now }
});

userSchema.set("toJSON", {
  transform(doc, result) {
    delete result.passwordHash;
    delete result.__v;
    return result;
  }
});

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
