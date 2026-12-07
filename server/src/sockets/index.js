const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const User = require("../models/User");
const { config } = require("../config/env");
const { setSocketServer } = require("../utils/emitter");

function getAllowedOrigins() {
  const origins = config.CLIENT_URL
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!origins.length || origins.some((origin) => origin.includes("*"))) {
    throw new Error("CLIENT_URL must contain explicit origins; wildcard origins are not allowed.");
  }

  return origins;
}

function attachSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
      return next(new Error("Unauthorized"));
    }

    let payload;
    try {
      payload = jwt.verify(token, config.JWT_SECRET);
    } catch {
      return next(new Error("Unauthorized"));
    }

    if (
      !payload
      || typeof payload !== "object"
      || typeof payload.sub !== "string"
      || !mongoose.isValidObjectId(payload.sub)
    ) {
      return next(new Error("Unauthorized"));
    }

    return User.findById(payload.sub)
      .then((user) => {
        if (!user) {
          return next(new Error("Unauthorized"));
        }

        socket.user = user;
        return next();
      })
      .catch(next);
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    socket.join(`role:${socket.user.role}`);
  });

  setSocketServer(io);
  return io;
}

module.exports = attachSockets;
