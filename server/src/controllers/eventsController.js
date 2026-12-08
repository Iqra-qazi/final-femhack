const Booking = require("../models/Booking");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const ProviderProfile = require("../models/ProviderProfile");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ROLES } = require("../utils/roles");

const EVENT_LIMIT = 100;

async function getEvents(req, res) {
  const since = new Date(req.query.since);
  if (!Number.isFinite(since.getTime())) {
    throw new AppError(400, "since must be a valid ISO timestamp.");
  }

  const serverTime = new Date();
  const bookingFilter = { updatedAt: { $gte: since } };
  if (req.user.role === ROLES.CUSTOMER) {
    bookingFilter.customer = req.user._id;
  } else if (req.user.role === ROLES.PROVIDER) {
    bookingFilter.provider = req.user._id;
  }

  const [bookings, notifications, unreadCount, walletUser] = await Promise.all([
    Booking.find(bookingFilter)
      .select("trackingNumber status updatedAt")
      .sort({ updatedAt: -1, _id: -1 })
      .limit(EVENT_LIMIT),
    Notification.find({
      user: req.user._id,
      createdAt: { $gte: since }
    })
      .select("type message bookingId read createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .limit(EVENT_LIMIT),
    Notification.countDocuments({ user: req.user._id, read: false }),
    User.findById(req.user._id).select("walletBalance")
  ]);

  const events = {
    bookings: bookings.map((booking) => ({
      bookingId: booking._id.toString(),
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      updatedAt: booking.updatedAt
    })),
    notifications,
    unreadCount,
    walletBalance: walletUser?.walletBalance ?? null,
    serverTime
  };

  if (req.user.role === ROLES.ADMIN) {
    const [changedProfiles, changedPayments, changedUsers] = await Promise.all([
      ProviderProfile.exists({ updatedAt: { $gte: since } }),
      Payment.exists({ status: "succeeded", paidAt: { $gte: since } }),
      User.exists({
        role: { $in: [ROLES.CUSTOMER, ROLES.PROVIDER] },
        createdAt: { $gte: since }
      })
    ]);
    if (events.bookings.length > 0 || changedProfiles || changedPayments || changedUsers) {
      events.statsChanged = true;
    }
  }

  return res.status(200).json({ success: true, ...events });
}

module.exports = { getEvents };
