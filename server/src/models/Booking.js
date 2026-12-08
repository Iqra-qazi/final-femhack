const mongoose = require("mongoose");
const { ALLOWED_ROLES } = require("../utils/roles");
const { BOOKING_STATUSES } = require("../utils/bookingStatuses");
const statusHistorySchema = new mongoose.Schema({
  status: { type: String, enum: BOOKING_STATUSES, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  changedByRole: { type: String, enum: ALLOWED_ROLES, required: true },
  changedAt: { type: Date, default: Date.now, required: true },
  note: { type: String, default: "", trim: true }
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  trackingNumber: { type: String, required: true, unique: true, trim: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
  area: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  scheduledAt: { type: Date, required: true },
  notes: { type: String, default: "", trim: true },
  price: {
    type: Number,
    required: true,
    min: 0,
    validate: { validator: Number.isInteger, message: "price must be an integer." }
  },
  status: { type: String, enum: BOOKING_STATUSES, default: "Requested", required: true },
  statusHistory: { type: [statusHistorySchema], default: [] },
  paymentStatus: { type: String, enum: ["Unpaid", "Paid"], default: "Unpaid", required: true }
}, { timestamps: true });

bookingSchema.index({ customer: 1, updatedAt: -1 });
bookingSchema.index({ provider: 1, updatedAt: -1 });

module.exports = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
