const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true },
  seq: {
    type: Number,
    default: 0,
    min: 0,
    validate: { validator: Number.isInteger, message: "seq must be an integer." }
  }
});

module.exports = mongoose.models.Counter || mongoose.model("Counter", counterSchema);
