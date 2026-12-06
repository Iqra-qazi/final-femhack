const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const config = Object.freeze({
  PORT: Number(process.env.PORT || 8000),
  MONGO_URI: process.env.MONGO_URI || "",
  JWT_SECRET: process.env.JWT_SECRET || "",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  ADMIN_INVITE_CODE: process.env.ADMIN_INVITE_CODE || "",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173"
});

function validateConfig() {
  if (!Number.isInteger(config.PORT) || config.PORT < 1 || config.PORT > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  if (!config.MONGO_URI) {
    throw new Error("MONGO_URI is required. Set it in server/.env.");
  }
  if (config.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long.");
  }
}

module.exports = { config, validateConfig };
