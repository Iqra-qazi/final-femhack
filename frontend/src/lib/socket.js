import { io } from "socket.io-client";

let socket = null;

export function createSocket(token) {
  if (!token) return null;
  if (socket?.auth?.token === token) return socket;

  disconnectSocket();
  const apiUrl = (import.meta.env.VITE_API_URL || window.location.origin)
    .replace(/\/api\/?$/i, "")
    .replace(/\/+$/, "");
  socket = io(apiUrl, {
    auth: { token },
    autoConnect: true,
    reconnection: true
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
