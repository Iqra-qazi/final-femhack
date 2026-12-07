const Payment = require("../models/Payment");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { emitWalletUpdate } = require("../utils/emitter");

async function getWallet(req, res) {
  const [user, recentPayments] = await Promise.all([
    User.findById(req.user._id).select("walletBalance"),
    Payment.find({ customer: req.user._id })
      .select("booking amount status paidAt createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .limit(10)
      .populate({
        path: "booking",
        select: "trackingNumber service",
        populate: { path: "service", select: "name" }
      })
  ]);

  if (!user) {
    throw new AppError(404, "User not found.");
  }

  return res.status(200).json({
    success: true,
    balance: user.walletBalance,
    recentPayments: recentPayments.map((payment) => ({
      id: payment._id,
      bookingId: payment.booking?._id || null,
      trackingNumber: payment.booking?.trackingNumber || null,
      service: payment.booking?.service?.name || null,
      amount: payment.amount,
      status: payment.status,
      paidAt: payment.paidAt || null,
      createdAt: payment.createdAt
    }))
  });
}

async function topup(req, res) {
  const user = await User.findOneAndUpdate(
    { _id: req.user._id },
    { $inc: { walletBalance: req.body.amount } },
    { new: true, runValidators: true }
  ).select("walletBalance");

  if (!user) {
    throw new AppError(404, "User not found.");
  }

  emitWalletUpdate(req.user._id, user.walletBalance);
  return res.status(200).json({
    success: true,
    label: "simulated",
    message: "Simulated top-up completed.",
    balance: user.walletBalance
  });
}

module.exports = { getWallet, topup };
