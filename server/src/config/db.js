const mongoose = require("mongoose");
const { config } = require("./env");

async function connectDB() {
  if (!config.MONGO_URI) {
    throw new Error("MONGO_URI is required before connecting to MongoDB.");
  }

  await mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  return mongoose.connection;
}

module.exports = connectDB;
