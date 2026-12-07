import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useNotifications } from "../context/NotificationContext.jsx";
import { translations } from "../lib/i18n.js";

function notificationPath(role, bookingId) {
  if (!bookingId) return null;
  if (role === "Provider") return `/provider/jobs/${bookingId}`;
  if (role === "Admin") return `/admin/bookings/${bookingId}`;
  return `/customer/bookings/${bookingId}`;
}

export default function NotificationBell({ language }) {
  const { role } = useAuth();
  const {
    notifications,
    unreadCount,
    notificationError,
    notificationsLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState("");
  const navigate = useNavigate();
  const copy = translations[language || "en"].realtime;

  async function openBell() {
    const nextOpen = !open;
    setOpen(nextOpen);
    setActionError("");
    if (nextOpen) await refreshNotifications();
  }

  async function selectNotification(notification) {
    try {
      if (!notification.read) await markAsRead(notification._id);
      const path = notificationPath(role, notification.bookingId);
      if (path) navigate(path);
      setOpen(false);
    } catch (error) {
      setActionError(error?.response?.data?.message || copy.actionError);
    }
  }

  async function selectMarkAllRead() {
    try {
      await markAllAsRead();
      setActionError("");
    } catch (error) {
      setActionError(error?.response?.data?.message || copy.actionError);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={openBell}
        aria-expanded={open}
        aria-label={`${copy.title}${unreadCount ? `, ${unreadCount} ${copy.unread}` : ""}`}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-lilac/25 text-cream hover:border-saffron hover:text-saffron"
      >
        <span aria-hidden="true">♢</span>
        {unreadCount > 0 ? (
          <span className="absolute -end-1 -top-1 min-w-5 rounded-full bg-terracotta px-1 text-[10px] font-bold leading-5 text-cream">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <section className="absolute end-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-lilac/20 bg-inkSoft shadow-2xl" aria-label={copy.title}>
          <div className="flex items-center justify-between gap-3 border-b border-lilac/15 p-4">
            <h2 className="font-display font-bold text-cream">{copy.title}</h2>
            <button type="button" onClick={selectMarkAllRead} disabled={!unreadCount} className="text-xs font-bold text-saffron disabled:opacity-40">
              {copy.markAllRead}
            </button>
          </div>
          {actionError || notificationError ? (
            <p role="alert" className="px-4 pt-3 text-xs text-terracotta">{actionError || notificationError}</p>
          ) : null}
          {notificationsLoading ? (
            <p className="p-5 text-sm text-cream/60">{copy.loading}</p>
          ) : notifications.length === 0 ? (
            <p className="p-5 text-sm text-cream/60">{copy.empty}</p>
          ) : (
            <ul className="max-h-80 divide-y divide-lilac/10 overflow-y-auto">
              {notifications.map((notification) => (
                <li key={notification._id}>
                  <button
                    type="button"
                    onClick={() => selectNotification(notification)}
                    className={`w-full px-4 py-3 text-start hover:bg-ink ${notification.read ? "text-cream/60" : "text-cream"}`}
                  >
                    <span className="flex items-start gap-2">
                      {!notification.read ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-firoza" aria-hidden="true" /> : null}
                      <span className="min-w-0 text-sm leading-6">{notification.message}</span>
                    </span>
                    <time className="mt-1 block ps-4 text-[10px] text-cream/45" dateTime={notification.createdAt}>
                      {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ""}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
