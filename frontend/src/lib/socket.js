import { useSyncExternalStore } from "react";
import { io } from "socket.io-client";

let socket = null;
let status = { connected: false, connecting: false };
const subscribers = new Set();

function publishStatus(nextStatus) {
  status = nextStatus;
  subscribers.forEach((subscriber) => subscriber());
}

function subscribe(subscriber) {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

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
  publishStatus({ connected: false, connecting: true });

  socket.on("connect", () => publishStatus({ connected: true, connecting: false }));
  socket.on("disconnect", () => publishStatus({ connected: false, connecting: true }));
  socket.on("connect_error", () => publishStatus({ connected: false, connecting: true }));
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  publishStatus({ connected: false, connecting: false });
}

export function useSocket() {
  const connection = useSyncExternalStore(subscribe, () => status, () => status);
  return { socket, ...connection };
}
