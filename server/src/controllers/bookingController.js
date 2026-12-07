const Booking = require("../models/Booking");
const Counter = require("../models/Counter");
const ProviderProfile = require("../models/ProviderProfile");
const Service = require("../models/Service");
const AppError = require("../utils/AppError");
const createNotification = require("../utils/notify");
const {
  emitBookingNew,
  emitBookingStatus,
  emitBookingCancelled,
  emitNotification,
  emitAdminEvent
} = require("../utils/emitter");
const { NEXT_BOOKING_STATUS } = require("../utils/bookingStatuses");
const { ROLES } = require("../utils/roles");
const { isOwner } = require("../middleware/ownership");

async function nextTrackingNumber() {
  const year = new Date().getFullYear();
  const key = `booking-${year}`;
  let counter;

  try {
    counter = await Counter.findOneAndUpdate(
      { key },
      { $inc: { seq: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
    counter = await Counter.findOneAndUpdate(
      { key },
      { $inc: { seq: 1 } },
      { new: true, runValidators: true }
    );
  }

  if (!counter) {
    throw new AppError(500, "Could not generate a booking tracking number.");
  }

  return `SH-${year}-${String(counter.seq).padStart(4, "0")}`;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getPagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  return { page, limit, skip: (page - 1) * limit };
}

async function create(req, res) {
  const { serviceId, providerId, area, address, scheduledAt, notes } = req.body;
  const schedule = new Date(scheduledAt);
  if (!Number.isFinite(schedule.getTime()) || schedule.getTime() <= Date.now()) {
    throw new AppError(400, "scheduledAt must be in the future.");
  }

  const [service, providerProfile] = await Promise.all([
    Service.findOne({ _id: serviceId, active: true }),
    ProviderProfile.findOne({ user: providerId, verificationStatus: "verified" })
      .populate({ path: "user", select: "role" })
  ]);

  if (!service) {
    throw new AppError(404, "Active service not found.");
  }
  if (!providerProfile || providerProfile.user?.role !== ROLES.PROVIDER) {
    throw new AppError(400, "A verified provider is required for this booking.");
  }
  if (providerProfile.category !== service.category) {
    throw new AppError(400, "The provider does not offer this service category.");
  }

  const trackingNumber = await nextTrackingNumber();
  const booking = await Booking.create({
    trackingNumber,
    customer: req.user._id,
    provider: providerId,
    service: service._id,
    area,
    address,
    scheduledAt: schedule,
    notes: typeof notes === "string" ? notes : "",
    price: service.basePrice,
    status: "Requested",
    statusHistory: [{
      status: "Requested",
      changedBy: req.user._id,
      changedByRole: req.user.role,
      changedAt: new Date(),
      note: ""
    }]
  });

  const notification = await createNotification(
    providerId,
    "booking_new",
    `New booking ${trackingNumber} has been requested.`,
    booking._id
  );
  emitBookingNew({
    ...booking.toObject(),
    serviceName: service.name
  });
  emitNotification(notification);
  emitAdminEvent("booking_new", {
    bookingId: booking._id,
    trackingNumber: booking.trackingNumber
  });

  return res.status(201).json({ success: true, booking });
}

async function listMine(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = req.user.role === ROLES.CUSTOMER
    ? { customer: req.user._id }
    : { provider: req.user._id };

  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.trackingNumber = {
      $regex: escapeRegExp(req.query.search.trim()),
      $options: "i"
    };
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "service", select: "name category basePrice" })
      .populate({ path: "provider", select: "name" })
      .populate({ path: "customer", select: "name" }),
    Booking.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    items,
    total,
    page,
    pages: Math.ceil(total / limit)
  });
}

async function getById(req, res) {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: "customer", select: "name" })
    .populate({ path: "service", select: "name category basePrice active" })
    .populate({ path: "provider", select: "name" });

  if (
    !booking
    || (
      req.user.role !== ROLES.ADMIN
      && !isOwner(booking, req.user, "customer")
      && !isOwner(booking, req.user, "provider")
    )
  ) {
    throw new AppError(404, "Booking not found.");
  }

  const providerId = booking.provider?._id;
  const verified = providerId
    ? Boolean(await ProviderProfile.exists({ user: providerId, verificationStatus: "verified" }))
    : false;
  const result = booking.toObject();
  result.provider = booking.provider
    ? { name: booking.provider.name, verified }
    : null;

  return res.status(200).json({ success: true, booking: result });
}

async function updateStatus(req, res) {
  const booking = await Booking.findOne({
    _id: req.params.id,
    provider: req.user._id
  });
  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }

  const nextStatus = NEXT_BOOKING_STATUS[booking.status];
  if (!nextStatus || req.body.status !== nextStatus) {
    throw new AppError(400, "Invalid booking status transition.");
  }

  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, provider: req.user._id, status: booking.status },
    {
      $set: { status: nextStatus },
      $push: {
        statusHistory: {
          status: nextStatus,
          changedBy: req.user._id,
          changedByRole: req.user.role,
          changedAt: new Date(),
          note: typeof req.body.note === "string" ? req.body.note : ""
        }
      }
    },
    { new: true, runValidators: true }
  );
  if (!updatedBooking) {
    throw new AppError(400, "Booking status changed; refresh and try again.");
  }

  const notification = await createNotification(
    updatedBooking.customer,
    "booking_status",
    `Booking ${updatedBooking.trackingNumber} status is now ${updatedBooking.status}.`,
    updatedBooking._id
  );
  emitBookingStatus(updatedBooking);
  emitNotification(notification);
  emitAdminEvent("booking_status", {
    bookingId: updatedBooking._id,
    trackingNumber: updatedBooking.trackingNumber
  });

  return res.status(200).json({ success: true, booking: updatedBooking });
}

async function cancel(req, res) {
  const booking = await Booking.findOne({
    _id: req.params.id,
    customer: req.user._id
  });
  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }
  if (!["Requested", "Accepted"].includes(booking.status)) {
    throw new AppError(400, "This booking can no longer be cancelled.");
  }

  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, customer: req.user._id, status: booking.status },
    {
      $set: { status: "Cancelled" },
      $push: {
        statusHistory: {
          status: "Cancelled",
          changedBy: req.user._id,
          changedByRole: req.user.role,
          changedAt: new Date(),
          note: typeof req.body.note === "string" ? req.body.note : ""
        }
      }
    },
    { new: true, runValidators: true }
  );
  if (!updatedBooking) {
    throw new AppError(400, "Booking status changed; refresh and try again.");
  }

  const notification = await createNotification(
    updatedBooking.provider,
    "booking_cancelled",
    `Booking ${updatedBooking.trackingNumber} has been cancelled.`,
    updatedBooking._id
  );
  emitBookingCancelled(updatedBooking);
  emitNotification(notification);
  emitAdminEvent("booking_cancelled", {
    bookingId: updatedBooking._id,
    trackingNumber: updatedBooking.trackingNumber
  });

  return res.status(200).json({ success: true, booking: updatedBooking });
}

module.exports = { create, listMine, getById, updateStatus, cancel };
