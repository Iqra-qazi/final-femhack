const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: {
    type: Number,
    required: true,
    min: 0,
    validate: { validator: Number.isInteger, message: "amount must be an integer." }
  },
  idempotencyKey: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ["pending", "succeeded", "failed"],
    required: true,
    trim: true
  },
  paidAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

paymentSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
paymentSchema.index(
  { booking: 1 },
  { unique: true, partialFilterExpression: { status: "succeeded" } }
);

module.exports = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
