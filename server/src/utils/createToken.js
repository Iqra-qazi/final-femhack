const jwt = require("jsonwebtoken");
const { config } = require("../config/env");

function createToken(userId) {
  return jwt.sign({ sub: userId.toString() }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN
  });
}

module.exports = createToken;
