const http = require("node:http");
const app = require("./app");
const connectDB = require("./config/db");
const { config, validateConfig } = require("./config/env");
const attachSockets = require("./sockets");

async function startServer() {
  if (process.env.VERCEL) {
    throw new Error("src/server.js is local-only; Vercel uses api/index.js.");
  }

  validateConfig();
  await connectDB();
  console.log("MongoDB connected");

  const server = http.createServer(app);
  attachSockets(server);

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.PORT, resolve);
  });
  console.log(`Listening on ${config.PORT}`);

  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}

module.exports = startServer;
