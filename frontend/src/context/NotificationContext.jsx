import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useAuth } from "./AuthContext.jsx";
import api from "../lib/api.js";
import { subscribeRealtime, useRealtimeStatus } from "../lib/realtime.js";
import { translations } from "../lib/i18n.js";

const NotificationContext = createContext(null);

function getLanguageCopy() {
  return translations[document.documentElement.lang === "ur" ? "ur" : "en"].realtime;
}

export function NotificationProvider({ children }) {
  const { user, token, logout } = useAuth();
  const userId = user?.id || user?._id || null;
  const { connected, connecting } = useRealtimeStatus();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const notificationIds = useRef(new Set());

  const showToast = useCallback((message) => {
    setToast({ id: Date.now(), message });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!token || !userId) return;
    setNotificationsLoading(true);
    setNotificationError("");
    try {
      const [listResponse, countResponse] = await Promise.all([
        api.get("/api/notifications?page=1&limit=10"),
        api.get("/api/notifications/unread-count")
      ]);
      if (!Array.isArray(listResponse.data?.items)) {
        throw new Error("Notifications response did not include an items array.");
      }
      setNotifications(listResponse.data.items);
      notificationIds.current = new Set(listResponse.data.items.map((item) => item._id));
      setUnreadCount(Number(countResponse.data?.unreadCount) || 0);
    } catch (error) {
      setNotificationError(
        error?.response?.data?.message || error.message || getLanguageCopy().loadError
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, [token, userId]);
  useEffect(() => {
    if (!token || !userId) {
      setNotifications([]);
      setUnreadCount(0);
      notificationIds.current.clear();
      setNotificationError("");
      setNotificationsLoading(false);
      return undefined;
    }

    let active = true;
    refreshNotifications();

    function handleNotification(notification) {
      if (!active || !notification?._id) return;
      const alreadyExists = notificationIds.current.has(notification._id);
      notificationIds.current.add(notification._id);
      setNotifications((current) => [
        notification,
        ...current.filter((item) => item._id !== notification._id)
      ].slice(0, 10));
      if (!alreadyExists && !notification.read) {
        setUnreadCount((count) => count + 1);
      }
      if (notification.type === "payment_succeeded") {
        window.dispatchEvent(new CustomEvent("sahulat:payment:succeeded", { detail: notification }));
      }
      if (!["booking_new", "booking_status", "booking_cancelled"].includes(notification.type)) {
        showToast(notification.message || getLanguageCopy().newNotification);
      }
    }

    function handleBookingNew(booking) {
      if (!active) return;
      window.dispatchEvent(new CustomEvent("sahulat:booking:new", { detail: booking }));
      showToast(`${getLanguageCopy().newBooking}: ${booking?.trackingNumber || ""}`.trim());
    }

    function handleBookingCreated(booking) {
      if (!active) return;
      window.dispatchEvent(new CustomEvent("sahulat:booking:created", { detail: booking }));
    }

    function handleBookingStatus(booking) {
      if (!active) return;
      window.dispatchEvent(new CustomEvent("sahulat:booking:status", { detail: booking }));
      showToast(`${getLanguageCopy().bookingUpdated}: ${booking?.trackingNumber || ""}`.trim());
    }

    function handleConnectionError(error) {
      if (error?.message === "Unauthorized") logout();
    }

    function handleUnreadCount(update) {
      if (active && typeof update?.unreadCount === "number") {
        setUnreadCount(update.unreadCount);
      }
    }

    function handleWalletUpdate(update) {
      if (!active) return;
      window.dispatchEvent(new CustomEvent("sahulat:wallet:update", { detail: update }));
    }

    function handleAdminUpdate(update) {
      if (!active) return;
      window.dispatchEvent(new CustomEvent("sahulat:admin:update", { detail: update }));
    }

    const unsubscribe = [
      subscribeRealtime("notification:new", handleNotification),
      subscribeRealtime("booking:new", handleBookingNew),
      subscribeRealtime("booking:created", handleBookingCreated),
      subscribeRealtime("booking:status", handleBookingStatus),
      subscribeRealtime("unread-count", handleUnreadCount),
      subscribeRealtime("wallet:update", handleWalletUpdate),
      subscribeRealtime("admin:update", handleAdminUpdate),
      subscribeRealtime("realtime:connect_error", handleConnectionError)
    ];

    return () => {
      active = false;
      unsubscribe.forEach((removeListener) => removeListener());
    };
  }, [token, userId, refreshNotifications, showToast, logout]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const markAsRead = useCallback(async (notificationId) => {
    const current = notifications.find((item) => item._id === notificationId);
    await api.patch(`/api/notifications/${notificationId}/read`);
    setNotifications((items) => items.map((item) => (
      item._id === notificationId ? { ...item, read: true } : item
    )));
    if (current && !current.read) {
      setUnreadCount((count) => Math.max(0, count - 1));
    }
  }, [notifications]);

  const markAllAsRead = useCallback(async () => {
    await api.patch("/api/notifications/read-all");
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
  }, []);

  const value = useMemo(() => ({
    connected,
    connecting,
    notifications,
    unreadCount,
    notificationError,
    notificationsLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    toast,
    dismissToast: () => setToast(null)
  }), [
    connected,
    connecting,
    notifications,
    unreadCount,
    notificationError,
    notificationsLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    toast
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used inside NotificationProvider.");
  }
  return context;
}
