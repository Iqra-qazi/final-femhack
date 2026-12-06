const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  basePrice: {
    type: Number,
    required: true,
    min: 0,
    validate: { validator: Number.isInteger, message: "basePrice must be an integer." }
  },
  maxPrice: {
    type: Number,
    min: 0,
    validate: {
      validator: (value) => value == null || Number.isInteger(value),
      message: "maxPrice must be an integer."
    }
  },
  active: { type: Boolean, default: true }
});

serviceSchema.pre("validate", function validatePriceRange() {
  if (this.maxPrice != null && this.maxPrice < this.basePrice) {
    this.invalidate("maxPrice", "maxPrice must be greater than or equal to basePrice.");
  }
});

module.exports = mongoose.models.Service || mongoose.model("Service", serviceSchema);
