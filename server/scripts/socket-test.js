const { io } = require("socket.io-client");

const email = process.argv[2];
const password = process.argv[3];
const apiBaseUrl = (process.argv[4] || "http://localhost:5000")
  .replace(/\/api\/?$/i, "")
  .replace(/\/+$/, "");

if (!email || !password) {
  console.error("Usage: node scripts/socket-test.js <email> <password> [api-base-url]");
  process.exit(1);
}

async function connect() {
  const response = await fetch(`${apiBaseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const result = await response.json();

  if (!response.ok || !result.token) {
    throw new Error(`Login failed with HTTP ${response.status}: ${result.message || "Authentication failed."}`);
  }

  const socket = io(apiBaseUrl, {
    auth: { token: result.token }
  });

  socket.on("connect", () => {
    console.log("Connected; listening for Sahulat events.");
  });
  socket.on("connect_error", (error) => {
    console.error(`Socket connection failed: ${error.message}`);
    process.exitCode = 1;
    socket.disconnect();
  });
  socket.onAny((event, ...args) => {
    const payload = args.length === 1 ? args[0] : args;
    console.log(`${event} ${JSON.stringify(payload)}`);
  });
}

connect().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
