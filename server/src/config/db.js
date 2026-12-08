const mongoose = require("mongoose");
const { config } = require("./env");

const cacheKey = Symbol.for("sahulat.mongoose");
const cache = globalThis[cacheKey] || { connection: null, promise: null };
globalThis[cacheKey] = cache;

async function connectDB() {
  if (!config.MONGO_URI) {
    throw new Error("MONGO_URI is required before connecting to MongoDB.");
  }

  if (mongoose.connection.readyState === 1) {
    cache.connection = mongoose.connection;
    return cache.connection;
  }
  if (cache.promise) {
    return cache.promise;
  }

  cache.promise = mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
    .then(() => {
      cache.connection = mongoose.connection;
      cache.promise = null;
      return cache.connection;
    })
    .catch((error) => {
      cache.promise = null;
      throw error;
    });

  return cache.promise;
}

module.exports = connectDB;
