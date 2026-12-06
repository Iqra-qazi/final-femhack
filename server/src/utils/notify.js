const Notification = require("../models/Notification");

function createNotification(userId, type, message, bookingId = null) {
  return Notification.create({ user: userId, type, message, bookingId });
}

module.exports = createNotification;
