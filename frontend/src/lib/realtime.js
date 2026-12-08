import { useSyncExternalStore } from "react";
import api from "./api.js";
import { createSocket, disconnectSocket } from "./socket.js";

const listeners = new Map();
const statusListeners = new Set();
const usesLocalSocket = import.meta.env.VITE_REALTIME === "socket" && !import.meta.env.PROD;

let activeToken = null;
let activeRole = null;
let socket = null;
let timer = null;
let generation = 0;
let inFlight = false;
let lastServerTime = null;
let visibilityHandler = null;
let socketEventHandler = null;
let status = { connected: false, connecting: false };
let unreadCount = null;
let walletBalance = null;
const seenBookings = new Map();
const seenNotifications = new Set();

function publishStatus(nextStatus) {
  status = nextStatus;
  statusListeners.forEach((listener) => listener());
}

function emitRealtime(eventName, payload) {
  listeners.get(eventName)?.forEach((listener) => listener(payload));
}

function subscribeStatus(listener) {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

export function subscribeRealtime(eventName, listener) {
  if (!listeners.has(eventName)) listeners.set(eventName, new Set());
  const eventListeners = listeners.get(eventName);
  eventListeners.add(listener);
  return () => {
    eventListeners.delete(listener);
    if (eventListeners.size === 0) listeners.delete(eventName);
  };
}

function clearTimer() {
  if (timer !== null) {
    window.clearTimeout(timer);
    timer = null;
  }
}

function schedulePoll(delay, currentGeneration) {
  clearTimer();
  if (
    currentGeneration !== generation
    || !activeToken
    || document.hidden
  ) return;

  timer = window.setTimeout(() => {
    timer = null;
    poll(currentGeneration);
  }, delay);
}

function applyEvents(data) {
  const bookings = Array.isArray(data.bookings) ? data.bookings : [];
  for (const booking of bookings) {
    if (!booking?.bookingId || !booking.updatedAt) continue;
    const updatedAt = new Date(booking.updatedAt).getTime();
    if (!Number.isFinite(updatedAt)) continue;
    const updateKey = `${updatedAt}:${booking.status}`;
    if (seenBookings.get(booking.bookingId) === updateKey) continue;
    seenBookings.set(booking.bookingId, updateKey);
    let eventName = null;
    if (booking.status === "Requested") {
      if (activeRole === "Provider") eventName = "booking:new";
      else if (activeRole === "Customer") eventName = "booking:created";
    } else if (activeRole === "Customer" || activeRole === "Provider") {
      eventName = "booking:status";
    }
    if (!eventName) continue;
    emitRealtime(eventName, {
      bookingId: booking.bookingId,
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      changedAt: booking.updatedAt
    });
  }

  const notifications = Array.isArray(data.notifications) ? data.notifications : [];
  for (const notification of notifications) {
    if (!notification?._id || seenNotifications.has(notification._id)) continue;
    seenNotifications.add(notification._id);
    emitRealtime("notification:new", notification);
  }

  if (typeof data.unreadCount === "number" && data.unreadCount !== unreadCount) {
    unreadCount = data.unreadCount;
    emitRealtime("unread-count", { unreadCount });
  }
  if (Number.isSafeInteger(data.walletBalance) && data.walletBalance !== walletBalance) {
    walletBalance = data.walletBalance;
    emitRealtime("wallet:update", { balance: walletBalance });
  }
  if (data.statsChanged === true) {
    emitRealtime("admin:update", { type: "stats_changed" });
  }
}

async function poll(currentGeneration) {
  if (
    currentGeneration !== generation
    || !activeToken
    || document.hidden
    || inFlight
  ) return;

  inFlight = true;
  try {
    const { data } = await api.get("/api/events", {
      params: { since: lastServerTime },
      headers: { Authorization: `Bearer ${activeToken}` }
    });
    if (currentGeneration !== generation) return;
    const nextServerTime = new Date(data?.serverTime);
    if (!Number.isFinite(nextServerTime.getTime())) {
      throw new Error("Events response did not include a valid serverTime.");
    }

    applyEvents(data);
    lastServerTime = nextServerTime.toISOString();
    publishStatus({ connected: true, connecting: false });
    schedulePoll(3000, currentGeneration);
  } catch (error) {
    if (currentGeneration !== generation) return;
    publishStatus({ connected: false, connecting: true });
    emitRealtime("realtime:error", error);
    schedulePoll(10000, currentGeneration);
  } finally {
    if (currentGeneration === generation) inFlight = false;
  }
}

function startSocketTransport(token) {
  socket = createSocket(token);
  if (!socket) return;

  const handleConnect = () => publishStatus({ connected: true, connecting: false });
  const handleDisconnect = () => publishStatus({ connected: false, connecting: true });
  const handleConnectError = (error) => {
    publishStatus({ connected: false, connecting: true });
    emitRealtime("realtime:connect_error", error);
  };
  socketEventHandler = (eventName, payload) => emitRealtime(eventName, payload);
  socket.on("connect", handleConnect);
  socket.on("disconnect", handleDisconnect);
  socket.on("connect_error", handleConnectError);
  socket.onAny(socketEventHandler);
  if (socket.connected) handleConnect();
}

export function startRealtime(token, role) {
  if (!token) return;
  if (activeToken === token) return;
  stopRealtime();
  activeToken = token;
  activeRole = role;
  generation += 1;
  const currentGeneration = generation;

  if (usesLocalSocket) {
    publishStatus({ connected: false, connecting: true });
    startSocketTransport(token);
    return;
  }

  lastServerTime = new Date(Date.now() - 1000).toISOString();
  seenBookings.clear();
  seenNotifications.clear();
  unreadCount = null;
  walletBalance = null;
  publishStatus({ connected: false, connecting: true });
  visibilityHandler = () => {
    if (document.hidden) {
      clearTimer();
      return;
    }
    publishStatus({ connected: false, connecting: true });
    poll(currentGeneration);
  };
  document.addEventListener("visibilitychange", visibilityHandler);
  schedulePoll(0, currentGeneration);
}

export function stopRealtime() {
  generation += 1;
  clearTimer();
  if (visibilityHandler) {
    document.removeEventListener("visibilitychange", visibilityHandler);
    visibilityHandler = null;
  }
  if (socket) {
    if (socketEventHandler) socket.offAny(socketEventHandler);
    socket = null;
    socketEventHandler = null;
    disconnectSocket();
  }
  activeToken = null;
  activeRole = null;
  lastServerTime = null;
  inFlight = false;
  seenBookings.clear();
  seenNotifications.clear();
  unreadCount = null;
  walletBalance = null;
  publishStatus({ connected: false, connecting: false });
}

export function useRealtimeStatus() {
  return useSyncExternalStore(
    subscribeStatus,
    () => status,
    () => status
  );
}
