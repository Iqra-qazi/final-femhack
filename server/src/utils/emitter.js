let io = null;

function setSocketServer(socketServer) {
  io = socketServer;
}

function getId(value) {
  const id = value && value._id ? value._id : value;
  return id && typeof id.toString === "function" ? id.toString() : null;
}

function emitToRooms(event, rooms, payload) {
  if (!io) return;

  try {
    for (const room of new Set(rooms.filter(Boolean))) {
      io.to(room).emit(event, payload);
    }
  } catch (error) {
    console.error(`Socket event "${event}" could not be emitted:`, error.message);
  }
}

function emitBookingNew(booking) {
  if (!io) return;

  try {
    const bookingId = getId(booking?._id || booking?.bookingId);
    const providerId = getId(booking?.provider);
    const serviceName = booking?.serviceName || booking?.service?.name;
    if (
      !bookingId
      || !providerId
      || typeof booking?.trackingNumber !== "string"
      || typeof serviceName !== "string"
      || typeof booking?.area !== "string"
      || !booking?.scheduledAt
    ) {
      console.error("Socket event \"booking:new\" skipped: booking fields are incomplete.");
      return;
    }

    emitToRooms("booking:new", [`user:${providerId}`], {
      bookingId,
      trackingNumber: booking.trackingNumber,
      serviceName,
      area: booking.area,
      scheduledAt: booking.scheduledAt
    });
  } catch (error) {
    console.error('Socket event "booking:new" could not be prepared:', error.message);
  }
}

function emitBookingStatus(booking) {
  if (!io) return;

  try {
    const bookingId = getId(booking?._id || booking?.bookingId);
    const customerId = getId(booking?.customer);
    const providerId = getId(booking?.provider);
    const history = booking?.statusHistory;
    const lastChange = Array.isArray(history) ? history[history.length - 1] : null;
    if (
      !bookingId
      || !customerId
      || !providerId
      || typeof booking?.trackingNumber !== "string"
      || typeof booking?.status !== "string"
      || !lastChange?.changedAt
    ) {
      console.error("Socket event \"booking:status\" skipped: booking fields are incomplete.");
      return;
    }

    emitToRooms("booking:status", [`user:${customerId}`, `user:${providerId}`], {
      bookingId,
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      changedAt: lastChange.changedAt
    });
  } catch (error) {
    console.error('Socket event "booking:status" could not be prepared:', error.message);
  }
}

function emitBookingCancelled(booking) {
  if (!io) return;

  try {
    const bookingId = getId(booking?._id || booking?.bookingId);
    const providerId = getId(booking?.provider);
    const history = booking?.statusHistory;
    const lastChange = Array.isArray(history) ? history[history.length - 1] : null;
    if (
      !bookingId
      || !providerId
      || typeof booking?.trackingNumber !== "string"
      || !lastChange?.changedAt
    ) {
      console.error('Socket event "booking:status" skipped: cancellation fields are incomplete.');
      return;
    }

    emitToRooms("booking:status", [`user:${providerId}`], {
      bookingId,
      trackingNumber: booking.trackingNumber,
      status: "Cancelled",
      changedAt: lastChange.changedAt
    });
  } catch (error) {
    console.error('Socket event "booking:status" cancellation could not be prepared:', error.message);
  }
}

function emitNotification(notification) {
  if (!io) return;

  try {
    const userId = getId(notification?.user);
    const notificationId = getId(notification?._id);
    if (!userId || !notificationId) {
      console.error('Socket event "notification:new" skipped: notification identifiers are missing.');
      return;
    }

    const payload = {
      _id: notificationId,
      user: userId,
      type: notification.type,
      message: notification.message,
      bookingId: notification.bookingId ? getId(notification.bookingId) : null,
      read: notification.read,
      createdAt: notification.createdAt
    };
    emitToRooms("notification:new", [`user:${userId}`], payload);
  } catch (error) {
    console.error('Socket event "notification:new" could not be prepared:', error.message);
  }
}

function emitAdminEvent(type, payload = {}) {
  if (!io) return;

  try {
    const allowedTypes = new Set([
      "booking_new",
      "booking_status",
      "booking_cancelled",
      "payment_succeeded",
      "provider_application",
      "provider_verified",
      "provider_rejected"
    ]);
    if (!allowedTypes.has(type)) {
      console.error('Socket event "admin:update" skipped: event type is not allowed.');
      return;
    }

    const safePayload = { type };
    const bookingId = getId(payload.bookingId);
    if (bookingId) safePayload.bookingId = bookingId;
    if (typeof payload.trackingNumber === "string") {
      safePayload.trackingNumber = payload.trackingNumber;
    }
    emitToRooms("admin:update", ["role:Admin"], safePayload);
  } catch (error) {
    console.error('Socket event "admin:update" could not be prepared:', error.message);
  }
}

function emitWalletUpdate(userId, balance) {
  if (!io) return;

  try {
    const id = getId(userId);
    if (!id || !Number.isSafeInteger(balance)) {
      console.error('Socket event "wallet:update" skipped: wallet fields are incomplete.');
      return;
    }
    emitToRooms("wallet:update", [`user:${id}`], { balance });
  } catch (error) {
    console.error('Socket event "wallet:update" could not be prepared:', error.message);
  }
}

module.exports = {
  setSocketServer,
  emitBookingNew,
  emitBookingStatus,
  emitBookingCancelled,
  emitNotification,
  emitAdminEvent,
  emitWalletUpdate
};
