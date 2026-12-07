const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { isOwner } = require("../middleware/ownership");
const createNotification = require("../utils/notify");
const {
  emitNotification,
  emitWalletUpdate,
  emitAdminEvent
} = require("../utils/emitter");
const { ROLES } = require("../utils/roles");

function paymentResult(payment) {
  return {
    id: payment._id,
    bookingId: payment.booking,
    amount: payment.amount,
    status: payment.status,
    paidAt: payment.paidAt || null,
    createdAt: payment.createdAt
  };
}

function sendReplay(res, payment) {
  res.set("Idempotent-Replay", "true");
  return res.status(200).json({ success: true, payment: paymentResult(payment) });
}

async function payBooking(req, res) {
  const idempotencyKey = req.get("Idempotency-Key").trim();
  const customerId = req.user._id;
  const existingPayment = await Payment.findOne({ customer: customerId, idempotencyKey });
  if (existingPayment) {
    return sendReplay(res, existingPayment);
  }

  const booking = await Booking.findById(req.params.bookingId);
  if (!booking || !isOwner(booking, req.user, "customer")) {
    throw new AppError(404, "Booking not found.");
  }
  if (booking.status === "Cancelled") {
    throw new AppError(409, "Cancelled bookings cannot be paid.");
  }
  if (booking.paymentStatus === "Paid") {
    throw new AppError(409, "This booking has already been paid.");
  }

  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id,
      customer: customerId,
      amount: booking.price,
      idempotencyKey,
      status: "pending"
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const racedPayment = await Payment.findOne({ customer: customerId, idempotencyKey });
    if (!racedPayment) {
      throw error;
    }
    return sendReplay(res, racedPayment);
  }

  const debitedUser = await User.findOneAndUpdate(
    { _id: customerId, walletBalance: { $gte: booking.price } },
    { $inc: { walletBalance: -booking.price } },
    { new: true, runValidators: true }
  ).select("_id walletBalance");

  if (!debitedUser) {
    await Payment.updateOne({ _id: payment._id }, { $set: { status: "failed" } });
    throw new AppError(402, "Insufficient wallet balance.");
  }

  const paidBooking = await Booking.findOneAndUpdate(
    {
      _id: booking._id,
      customer: customerId,
      paymentStatus: { $ne: "Paid" },
      status: { $ne: "Cancelled" }
    },
    { $set: { paymentStatus: "Paid" } },
    { new: true, runValidators: true }
  );

  if (!paidBooking) {
    const refundedUser = await User.findOneAndUpdate(
      { _id: customerId },
      { $inc: { walletBalance: booking.price } },
      { new: true, runValidators: true }
    ).select("_id");
    if (!refundedUser) {
      throw new AppError(500, "Payment could not complete and the wallet refund failed.");
    }
    await Payment.updateOne({ _id: payment._id }, { $set: { status: "failed" } });
    throw new AppError(409, "This booking has already been paid or cancelled.");
  }

  const paidAt = new Date();
  await Payment.updateOne(
    { _id: payment._id },
    { $set: { status: "succeeded", paidAt } },
    { runValidators: true }
  );

  const [customerNotification, providerNotification] = await Promise.all([
    createNotification(
      paidBooking.customer,
      "payment_succeeded",
      `Payment for booking ${paidBooking.trackingNumber} succeeded.`,
      paidBooking._id
    ),
    createNotification(
      paidBooking.provider,
      "payment_succeeded",
      `Payment for booking ${paidBooking.trackingNumber} was received.`,
      paidBooking._id
    )
  ]);
  emitNotification(customerNotification);
  emitNotification(providerNotification);

  const completedPayment = await Payment.findById(payment._id);
  if (!completedPayment || completedPayment.status !== "succeeded") {
    throw new AppError(500, "Payment could not be finalized.");
  }
  emitWalletUpdate(customerId, debitedUser.walletBalance);
  emitAdminEvent("payment_succeeded", {
    bookingId: paidBooking._id,
    trackingNumber: paidBooking.trackingNumber
  });
  return res.status(200).json({
    success: true,
    payment: paymentResult(completedPayment)
  });
}

async function getReceipt(req, res) {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: "customer", select: "name" })
    .populate({ path: "provider", select: "name" })
    .populate({ path: "service", select: "name" });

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

  if (!booking.customer || !booking.provider || !booking.service) {
    throw new AppError(404, "Receipt not found.");
  }

  const payment = await Payment.findOne({ booking: booking._id, status: "succeeded" })
    .sort({ paidAt: -1, _id: -1 });
  if (!payment || booking.paymentStatus !== "Paid") {
    throw new AppError(404, "Receipt not found.");
  }

  return res.status(200).json({
    success: true,
    receipt: {
      trackingNumber: booking.trackingNumber,
      customer: { name: booking.customer.name },
      provider: { name: booking.provider.name },
      service: { name: booking.service.name },
      amount: payment.amount,
      paymentStatus: payment.status,
      paidAt: payment.paidAt,
      paymentId: payment._id
    }
  });
}

module.exports = { payBooking, getReceipt };
