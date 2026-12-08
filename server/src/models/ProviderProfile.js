const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
  url: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  storageProvider: { type: String, enum: ["local", "cloudinary"], default: "local" },
  publicId: { type: String, default: "" }
}, { _id: false });

const providerProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  category: { type: String, default: "", trim: true },
  area: { type: String, default: "", trim: true },
  bio: { type: String, default: "", trim: true, maxlength: 500 },
  documents: { type: [documentSchema], default: [] },
  verificationStatus: {
    type: String,
    enum: ["pending", "verified", "rejected"],
    default: "pending",
    required: true
  },
  rejectionReason: { type: String, default: "", trim: true }
}, { timestamps: true });

module.exports = mongoose.models.ProviderProfile
  || mongoose.model("ProviderProfile", providerProfileSchema);
